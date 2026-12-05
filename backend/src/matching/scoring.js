const calculateScore = (studentProfile, studentPref, candidateProfile, candidatePref) => {
  const breakdown = {
    roomPreference: 0,
    sleepSchedule: 0,
    foodPreference: 0,
    location: 0,
    budget: 0,
    lifestyle: 0,
    cleanliness: 0,
    interests: 0,
    careerGoals: 0,
    floorPreference: 0
  };

  const matchedReasons = [];
  const mismatchReasons = [];

  if (!studentPref || !candidatePref) {
    return { compatibilityScore: 0, breakdown, matchedReasons, mismatchReasons };
  }

  // Helper to score identical exact match strings
  const scoreExactMatch = (field, maxScore, category) => {
    const val1 = studentPref[field];
    const val2 = candidatePref[field];
    if (val1 && val2) {
      if (val1.toLowerCase() === val2.toLowerCase()) {
        breakdown[category] = maxScore;
        matchedReasons.push(`Both prefer ${val1} for ${field}`);
      } else {
        // Mismatch
        mismatchReasons.push(`Different ${field} preferences (${val1} vs ${val2})`);
      }
    } else if (val1 || val2) {
       // Partial info, give partial score
       breakdown[category] = Math.round(maxScore / 2);
    } else {
       // Neither cares
       breakdown[category] = maxScore;
    }
  };

  // 1. Room preference (20%)
  scoreExactMatch('roomType', 20, 'roomPreference');

  // 2. Sleep schedule (15%)
  scoreExactMatch('sleep', 15, 'sleepSchedule');

  // 3. Food preference (10%)
  scoreExactMatch('food', 10, 'foodPreference');

  // 4. Location (10%) - Combining State, City, Area
  let locationScore = 0;
  if (studentPref.city === candidatePref.city) locationScore += 6;
  if (studentPref.area && candidatePref.area && studentPref.area === candidatePref.area) locationScore += 4;
  if (!studentPref.city && !candidatePref.city) locationScore = 10;
  breakdown.location = locationScore;
  if (locationScore >= 6) matchedReasons.push('Matching location preferences');

  // 5. Budget (10%)
  const sMin = studentPref.budgetMin || 0;
  const sMax = studentPref.budgetMax || 999999;
  const cMin = candidatePref.budgetMin || 0;
  const cMax = candidatePref.budgetMax || 999999;
  const overlapMin = Math.max(sMin, cMin);
  const overlapMax = Math.min(sMax, cMax);
  
  if (overlapMin <= overlapMax) {
    breakdown.budget = 10;
    matchedReasons.push('Budgets overlap perfectly');
  } else {
    // Should be handled by hard filter, but just in case
    breakdown.budget = 0;
    mismatchReasons.push('Budgets do not overlap');
  }

  // 6. Lifestyle (10%)
  scoreExactMatch('lifestyle', 10, 'lifestyle');

  // 7. Cleanliness (10%)
  scoreExactMatch('cleanliness', 10, 'cleanliness');

  // 8. Interests/Hobbies (5%)
  const sInterests = (studentProfile.studentInterests || []).map(i => i.interest?.name.toLowerCase());
  const cInterests = (candidateProfile.studentInterests || []).map(i => i.interest?.name.toLowerCase());
  const sharedInterests = sInterests.filter(i => cInterests.includes(i));
  if (sInterests.length === 0 && cInterests.length === 0) {
    breakdown.interests = 5; // Neither has interests, full score
  } else if (sharedInterests.length > 0) {
    breakdown.interests = 5;
    matchedReasons.push(`Shared interests: ${sharedInterests.join(', ')}`);
  } else {
    mismatchReasons.push('No shared interests');
  }

  // 9. Career/Goals (5%)
  if (studentProfile.goals && candidateProfile.goals) {
    if (studentProfile.goals.toLowerCase().trim() === candidateProfile.goals.toLowerCase().trim()) {
      breakdown.careerGoals = 5;
      matchedReasons.push('Similar career goals');
    }
  } else {
    // Give neutral score if not specified
    breakdown.careerGoals = 3;
  }

  // 10. Floor preference (5%)
  scoreExactMatch('floor', 5, 'floorPreference');

  // Sum up total
  let compatibilityScore = 0;
  for (const key in breakdown) {
    compatibilityScore += breakdown[key];
  }

  return {
    compatibilityScore,
    breakdown,
    matchedReasons,
    mismatchReasons
  };
};

const extractFeatures = (studentProfile, studentPref, candidateProfile, candidatePref) => {
  // Same logic but just outputting scaled 0-1 values for ML model
  const features = {
    roomType_match: 0,
    sleep_match: 0,
    food_match: 0,
    location_match: 0,
    budget_overlap: 0,
    lifestyle_match: 0,
    cleanliness_match: 0,
    interests_overlap: 0,
    goals_match: 0,
    floor_match: 0
  };
  
  if (!studentPref || !candidatePref) return features;

  const scoreExact = (field) => {
    const val1 = studentPref[field];
    const val2 = candidatePref[field];
    if (val1 && val2) return val1.toLowerCase() === val2.toLowerCase() ? 1 : 0;
    if (val1 || val2) return 0.5;
    return 1;
  };

  features.roomType_match = scoreExact('roomType');
  features.sleep_match = scoreExact('sleep');
  features.food_match = scoreExact('food');
  
  let loc = 0;
  if (studentPref.city === candidatePref.city) loc += 0.6;
  if (studentPref.area && candidatePref.area && studentPref.area === candidatePref.area) loc += 0.4;
  if (!studentPref.city && !candidatePref.city) loc = 1.0;
  features.location_match = loc;

  const sMin = studentPref.budgetMin || 0;
  const sMax = studentPref.budgetMax || 999999;
  const cMin = candidatePref.budgetMin || 0;
  const cMax = candidatePref.budgetMax || 999999;
  features.budget_overlap = (Math.max(sMin, cMin) <= Math.min(sMax, cMax)) ? 1 : 0;

  features.lifestyle_match = scoreExact('lifestyle');
  features.cleanliness_match = scoreExact('cleanliness');

  const sInterests = (studentProfile.studentInterests || []).map(i => i.interest?.name.toLowerCase());
  const cInterests = (candidateProfile.studentInterests || []).map(i => i.interest?.name.toLowerCase());
  const shared = sInterests.filter(i => cInterests.includes(i));
  if (sInterests.length === 0 && cInterests.length === 0) features.interests_overlap = 1;
  else if (shared.length > 0) features.interests_overlap = 1;

  if (studentProfile.goals && candidateProfile.goals) {
    features.goals_match = (studentProfile.goals.toLowerCase().trim() === candidateProfile.goals.toLowerCase().trim()) ? 1 : 0;
  } else {
    features.goals_match = 0.6;
  }

  features.floor_match = scoreExact('floor');

  return features;
};

module.exports = { calculateScore, extractFeatures };

