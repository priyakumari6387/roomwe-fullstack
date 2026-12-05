const validateStudentProfile = (req, res, next) => {
  const { age, gender, interests } = req.body;

  if (age && (isNaN(age) || age < 16 || age > 100)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid age (16-100)' });
  }

  if (gender && !['Male', 'Female', 'Other'].includes(gender)) {
    return res.status(400).json({ success: false, message: 'Gender must be Male, Female, or Other' });
  }

  if (interests && !Array.isArray(interests)) {
    return res.status(400).json({ success: false, message: 'Interests must be an array of strings' });
  }

  next();
};

module.exports = { validateStudentProfile };
