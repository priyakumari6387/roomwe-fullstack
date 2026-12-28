const validateRegister = (req, res, next) => {
  const email = String(req.body.email || '').trim();
  const { password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email' });
  }

  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  if (role && !['STUDENT', 'HOSTEL_OWNER', 'ADMIN'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role specified' });
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password' });
  }

  next();
};

module.exports = { validateRegister, validateLogin };
