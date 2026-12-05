const prisma = require('../utils/prismaClient');
const { deleteByPattern } = require('../services/cacheService');

// Helper to calculate profile completion
const calculateCompletion = (profile, prefs = null, interestsCount = 0) => {
  if (!profile) return 0;

  const profileFields = ['name', 'age', 'gender', 'college', 'course', 'year', 'city', 'goals', 'photo'];
  const prefFields = ['roomType', 'sleep', 'food', 'lifestyle', 'cleanliness', 'budgetMax'];
  let filled = 0;

  profileFields.forEach(field => {
    if (profile[field] !== null && profile[field] !== undefined && profile[field] !== '') {
      filled++;
    }
  });

  if (prefs) {
    prefFields.forEach(field => {
      if (prefs[field] !== null && prefs[field] !== undefined && prefs[field] !== '') {
        filled++;
      }
    });
  }

  if (interestsCount > 0) filled++;

  const total = profileFields.length + prefFields.length + 1;
  return Math.round((filled / total) * 100);
};

// @desc    Get current student profile
// @route   GET /api/students/me
// @access  Private (STUDENT)
const getProfile = async (req, res, next) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        studentInterests: {
          include: {
            interest: true
          }
        }
      }
    });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const prefs = await prisma.studentPreference.findUnique({ where: { userId: req.user.id } });

    // Format interests to simple array of strings
    const formattedProfile = {
      ...profile,
      interests: profile.studentInterests.map(si => si.interest.name),
      completionPercentage: calculateCompletion(profile, prefs, profile.studentInterests.length)
    };
    
    // Remove relation field for cleaner response
    delete formattedProfile.studentInterests;

    res.json({ success: true, data: formattedProfile });
  } catch (error) {
    next(error);
  }
};

// @desc    Update student profile
// @route   PUT /api/students/me
// @access  Private (STUDENT)
const updateProfile = async (req, res, next) => {
  try {
    const {
      name, age, gender, college, course, branch, year, semester,
      hometown, city, state, goals, talents, domainSkills, interests
    } = req.body;

    let profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id }
    });

    if (!profile) {
       profile = await prisma.studentProfile.create({
          data: { userId: req.user.id, name: name || req.user.email.split('@')[0] }
       });
    }

    const updateData = {
      name: name !== undefined ? name : profile.name,
      age: age !== undefined ? age : profile.age,
      gender: gender !== undefined ? gender : profile.gender,
      college: college !== undefined ? college : profile.college,
      course: course !== undefined ? course : profile.course,
      branch: branch !== undefined ? branch : profile.branch,
      year: year !== undefined ? year : profile.year,
      semester: semester !== undefined ? semester : profile.semester,
      hometown: hometown !== undefined ? hometown : profile.hometown,
      city: city !== undefined ? city : profile.city,
      state: state !== undefined ? state : profile.state,
      goals: goals !== undefined ? goals : profile.goals,
      talents: talents !== undefined ? talents : profile.talents,
      domainSkills: domainSkills !== undefined ? domainSkills : profile.domainSkills,
    };

    // If interests are provided, we update them in a transaction
    if (interests && Array.isArray(interests)) {
      await prisma.$transaction(async (tx) => {
        // Clear existing interests for this student
        await tx.studentInterest.deleteMany({
          where: { studentId: profile.id }
        });

        for (const interestName of interests) {
          // Find or create the interest
          const interestStr = interestName.trim().toLowerCase();
          if (!interestStr) continue;

          let interest = await tx.interest.findUnique({
            where: { name: interestStr }
          });

          if (!interest) {
            interest = await tx.interest.create({
              data: { name: interestStr }
            });
          }

          // Link to student
          await tx.studentInterest.create({
            data: {
              studentId: profile.id,
              interestId: interest.id
            }
          });
        }
      });
    }

    const updatedProfile = await prisma.studentProfile.update({
      where: { userId: req.user.id },
      data: updateData,
      include: {
        studentInterests: {
          include: { interest: true }
        }
      }
    });

    const prefs = await prisma.studentPreference.findUnique({ where: { userId: req.user.id } });

    const formattedProfile = {
      ...updatedProfile,
      interests: updatedProfile.studentInterests.map(si => si.interest.name),
      completionPercentage: calculateCompletion(updatedProfile, prefs, updatedProfile.studentInterests.length)
    };
    delete formattedProfile.studentInterests;

    try {
      await deleteByPattern('roomwe:recommendations:*');
    } catch (cacheError) {
      console.warn('Failed to invalidate recommendation cache:', cacheError.message);
    }

    res.json({ success: true, message: 'Profile updated successfully', data: formattedProfile });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload profile photo
// @route   POST /api/students/me/photo
// @access  Private (STUDENT)
const uploadPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    const photoUrl = `/uploads/profiles/${req.file.filename}`;

    const profile = await prisma.studentProfile.update({
      where: { userId: req.user.id },
      data: { photo: photoUrl },
      include: { studentInterests: true }
    });
    const prefs = await prisma.studentPreference.findUnique({ where: { userId: req.user.id } });

    res.json({
      success: true,
      message: 'Photo uploaded successfully',
      data: {
        photo: photoUrl,
        completionPercentage: calculateCompletion(profile, prefs, profile.studentInterests.length)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadPhoto
};
