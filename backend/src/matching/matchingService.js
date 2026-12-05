const { checkHardFilters } = require('./hardFilters');
const { calculateScore } = require('./scoring');

const calculateMatch = (studentObj, candidateObj) => {
  const { studentPref, ...studentProfile } = studentObj;
  const { studentPref: candidatePref, ...candidateProfile } = candidateObj;

  // 1. Hard Filters
  const passesHardFilters = checkHardFilters(studentProfile, studentPref, candidateProfile, candidatePref);
  
  if (!passesHardFilters) {
    return {
      studentId: candidateProfile.userId, // The ID of the candidate
      compatibilityScore: 0,
      breakdown: {},
      matchedReasons: [],
      mismatchReasons: ['Did not pass hard filters (gender, budget, or location constraints)'],
      candidate: { ...candidateProfile, preferences: candidatePref || null }
    };
  }

  // 2. Score Calculation
  const result = calculateScore(studentProfile, studentPref, candidateProfile, candidatePref);

  return {
    studentId: candidateProfile.userId,
    compatibilityScore: result.compatibilityScore,
    breakdown: result.breakdown,
    matchedReasons: result.matchedReasons,
    mismatchReasons: result.mismatchReasons,
    candidate: { ...candidateProfile, preferences: candidatePref || null }
  };
};

module.exports = { calculateMatch };
