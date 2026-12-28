const prisma = require('../utils/prismaClient');
const { calculateMatch } = require('../matching/matchingService');
const { calculateScore } = require('../matching/scoring');

function getHardFilterMismatches(studentProfile, studentPref, candidateProfile, candidatePref) {
  const reasons = [];
  if (!studentPref || !candidatePref) return reasons;
  if (studentPref.roomType && candidatePref.roomType &&
      studentPref.roomType.toLowerCase() !== candidatePref.roomType.toLowerCase()) {
    reasons.push(`Different room type (${studentPref.roomType} vs ${candidatePref.roomType})`);
  }
  if (studentProfile.gender && candidateProfile.gender &&
      studentProfile.gender.toLowerCase() !== candidateProfile.gender.toLowerCase()) {
    reasons.push(`Different gender (${studentProfile.gender} vs ${candidateProfile.gender})`);
  }
  if (studentPref.city && candidatePref.city &&
      studentPref.city.toLowerCase() !== candidatePref.city.toLowerCase()) {
    reasons.push(`Different city (${studentPref.city} vs ${candidatePref.city})`);
  }
  const sMin = studentPref.budgetMin || 0;
  const sMax = studentPref.budgetMax || 999999;
  const cMin = candidatePref.budgetMin || 0;
  const cMax = candidatePref.budgetMax || 999999;
  if (Math.max(sMin, cMin) > Math.min(sMax, cMax)) {
    reasons.push('Budgets do not overlap');
  }
  return reasons;
}

// @desc    Get matching recommendations for current user
// @route   GET /api/matches/recommendations
// @access  Private (STUDENT)
const getRecommendations = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const includeAll = req.query.includeAll === 'true';
    const skip = (page - 1) * limit;

    const { getCache, setCache } = require('../services/cacheService');
    const cacheKey = `roomwe:recommendations:${req.user.id}:${page}:${limit}:${includeAll ? 'all' : 'compat'}`;
    
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    // Fetch the current student's full profile and preferences
    const studentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        studentProfile: {
          include: { studentInterests: { include: { interest: true } } }
        },
        studentPreference: true
      }
    });

    if (!studentUser.studentProfile || !studentUser.studentPreference) {
      if (!includeAll) {
        return res.status(400).json({ success: false, message: 'Incomplete profile or preferences. Please complete them first.' });
      }
      const others = await prisma.user.findMany({
        where: {
          id: { not: req.user.id },
          role: 'STUDENT',
          studentProfile: { isNot: null },
        },
        include: {
          studentProfile: {
            include: { studentInterests: { include: { interest: true } } },
          },
          studentPreference: true,
        },
      });
      const list = others.map((c) => ({
        studentId: c.id,
        compatibilityScore: 0,
        hardFilterPassed: false,
        profileIncomplete: !c.studentPreference,
        isMlScored: false,
        breakdown: {},
        matchedReasons: [],
        mismatchReasons: ['Complete your own profile & room preferences to see AI Match %'],
        candidate: { ...c.studentProfile, preferences: c.studentPreference || null },
      }));
      return res.json({
        success: true,
        needsOwnPreferences: true,
        count: list.length,
        total: list.length,
        page: 1,
        pages: 1,
        data: list,
      });
    }

    const { studentPreference: studentPref, studentProfile } = studentUser;
    const studentObj = { ...studentProfile, studentPref, userId: req.user.id };

    // Find other students
    const candidates = await prisma.user.findMany({
      where: {
        id: { not: req.user.id }, // Exclude self
        role: 'STUDENT',
        studentProfile: { isNot: null },
        ...(includeAll ? {} : { studentPreference: { isNot: null } })
      },
      include: {
        studentProfile: {
          include: { studentInterests: { include: { interest: true } } }
        },
        studentPreference: true
      }
    });

    const { checkHardFilters } = require('../matching/hardFilters');
    const { extractFeatures } = require('../matching/scoring');
    const axios = require('axios');

    const recommendations = [];
    const mlCandidates = [];

    // First pass: Hard filters and rule-based fallback calculation
    for (const candidate of candidates) {
      const { studentPreference: candidatePref, studentProfile: candidateProfile } = candidate;
      const candidateObj = { ...candidateProfile, studentPref: candidatePref, userId: candidate.id };

      if (!candidatePref) {
        if (includeAll) {
          recommendations.push({
            studentId: candidate.id,
            compatibilityScore: 0,
            hardFilterPassed: false,
            profileIncomplete: true,
            breakdown: {},
            matchedReasons: [],
            mismatchReasons: ['Room preferences not filled yet'],
            candidate: { ...candidateProfile, preferences: null }
          });
        }
        continue;
      }

      const passesHardFilters = checkHardFilters(studentObj, studentObj.studentPref, candidateObj, candidateObj.studentPref);
      if (!passesHardFilters) {
        if (includeAll) {
          const soft = calculateScore(studentObj, studentObj.studentPref, candidateObj, candidateObj.studentPref);
          const hardReasons = getHardFilterMismatches(studentProfile, studentPref, candidateProfile, candidatePref);
          recommendations.push({
            studentId: candidate.id,
            compatibilityScore: soft.compatibilityScore,
            hardFilterPassed: false,
            profileIncomplete: false,
            breakdown: soft.breakdown,
            matchedReasons: soft.matchedReasons,
            mismatchReasons: [...hardReasons, ...soft.mismatchReasons],
            candidate: { ...candidateProfile, preferences: candidatePref }
          });
        }
        continue;
      }

      const matchResult = calculateMatch(studentObj, candidateObj);
      matchResult.hardFilterPassed = true;
      matchResult.profileIncomplete = false;

      if (matchResult.compatibilityScore > 0 || includeAll) {
        recommendations.push(matchResult);
        // Prepare features for ML Service
        const features = extractFeatures(studentObj, studentObj.studentPref, candidateObj, candidateObj.studentPref);
        mlCandidates.push({
          candidateId: candidate.id,
          ...features
        });
      }
    }

    // Try to get ML Scores
    try {
      if (mlCandidates.length > 0) {
        const mlPayload = {
          studentId: req.user.id,
          candidates: mlCandidates
        };
        
        // Timeout 500ms to fail fast and fallback
        const mlResponse = await axios.post('http://localhost:8000/predict', mlPayload, { timeout: 500 });
        
        if (mlResponse.data && mlResponse.data.success) {
          const predictions = mlResponse.data.predictions;
          const scoreMap = {};
          for (const p of predictions) {
             scoreMap[p.candidateId] = p.mlScore;
          }
          
          // Override scores with ML scores
          for (const rec of recommendations) {
             if (scoreMap[rec.studentId] !== undefined) {
                // Preserve genuine perfect match scores (100) from rule-based scoring
                if (rec.compatibilityScore !== 100) {
                  rec.compatibilityScore = scoreMap[rec.studentId];
                }
                rec.isMlScored = true;
             }
          }
        }
      }
    } catch (error) {
      // ML Service failed, timed out, or unavailable. Fallback silently to rule-based scores.
      console.warn('ML Service unavailable or failed, falling back to rule-based scoring:', error.message);
    }

    // Sort by hardFilterPassed first, then complete profile, then compatibility score descending
    recommendations.sort((a, b) => {
      if (Boolean(b.hardFilterPassed) !== Boolean(a.hardFilterPassed)) {
        return Number(Boolean(b.hardFilterPassed)) - Number(Boolean(a.hardFilterPassed));
      }
      if (Boolean(a.profileIncomplete) !== Boolean(b.profileIncomplete)) {
        return Number(Boolean(a.profileIncomplete)) - Number(Boolean(b.profileIncomplete));
      }
      return b.compatibilityScore - a.compatibilityScore;
    });

    // Manual Pagination
    const total = recommendations.length;
    const paginated = recommendations.slice(skip, skip + limit);

    const responseData = {
      success: true,
      count: paginated.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: paginated
    };

    await setCache(cacheKey, responseData, 300); // Cache for 5 minutes

    res.json(responseData);
  } catch (error) {
    next(error);
  }
};

// @desc    Calculate score with a specific user
// @route   POST /api/matches/calculate
// @access  Private (STUDENT)
const calculateExactMatch = async (req, res, next) => {
  try {
    const { candidateId } = req.body;

    if (!candidateId) {
      return res.status(400).json({ success: false, message: 'Please provide candidateId' });
    }

    if (candidateId === req.user.id) {
       return res.status(400).json({ success: false, message: 'Cannot match with yourself' });
    }

    const studentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        studentProfile: { include: { studentInterests: { include: { interest: true } } } },
        studentPreference: true
      }
    });

    if (!studentUser.studentProfile || !studentUser.studentPreference) {
      return res.status(400).json({ success: false, message: 'Incomplete profile or preferences' });
    }

    const candidateUser = await prisma.user.findUnique({
      where: { id: candidateId },
      include: {
        studentProfile: { include: { studentInterests: { include: { interest: true } } } },
        studentPreference: true
      }
    });

    if (!candidateUser || !candidateUser.studentProfile || !candidateUser.studentPreference) {
      return res.status(404).json({ success: false, message: 'Candidate not found or has incomplete profile' });
    }

    const studentObj = { ...studentUser.studentProfile, studentPref: studentUser.studentPreference, userId: req.user.id };
    const candidateObj = { ...candidateUser.studentProfile, studentPref: candidateUser.studentPreference, userId: candidateId };

    const matchResult = calculateMatch(studentObj, candidateObj);

    res.json({ success: true, data: matchResult });
  } catch (error) {
    next(error);
  }
};

module.exports = { getRecommendations, calculateExactMatch };
