const checkHardFilters = (studentProfile, studentPref, candidateProfile, candidatePref) => {
  // If either has no preference set at all, we can't reliably hard filter, assume pass for now or fail. 
  // We'll pass them but score might be low.
  if (!studentPref || !candidatePref) return true;

  // 1. Room Type Compatibility
  // Both must either not care, or have matching roomType preferences.
  if (studentPref.roomType && candidatePref.roomType) {
    if (studentPref.roomType.toLowerCase() !== candidatePref.roomType.toLowerCase()) {
      return false; // Incompatible room type
    }
  }

  // 2. Gender compatibility (Assuming we enforce same gender unless explicitly stated otherwise, or if user explicitly wants same gender).
  // Schema doesn't have gender preference in StudentPreference, but usually hostels are strictly segregated. 
  // Let's enforce same gender if both have gender set.
  if (studentProfile.gender && candidateProfile.gender) {
    if (studentProfile.gender.toLowerCase() !== candidateProfile.gender.toLowerCase()) {
      return false;
    }
  }

  // 3. Location preference (City level hard filter if explicitly requested)
  // If one strictly wants Mumbai, the other MUST be looking for Mumbai (or already in Mumbai).
  if (studentPref.city && candidatePref.city) {
    if (studentPref.city.toLowerCase() !== candidatePref.city.toLowerCase()) {
      return false;
    }
  }

  // 4. Budget Compatibility
  // Their budget ranges must overlap.
  const sMin = studentPref.budgetMin || 0;
  const sMax = studentPref.budgetMax || 999999;
  const cMin = candidatePref.budgetMin || 0;
  const cMax = candidatePref.budgetMax || 999999;

  // Overlap condition: max of mins <= min of maxes
  if (Math.max(sMin, cMin) > Math.min(sMax, cMax)) {
    return false; // No budget overlap
  }

  return true; // All hard filters passed
};

module.exports = { checkHardFilters };
