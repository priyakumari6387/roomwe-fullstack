const express = require('express');
const {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRegister, validateLogin } = require('../validators/authValidators');
const { rateLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

// Rate limit: max 10 requests per minute
const authLimiter = rateLimiter('rate_limit:auth', 10, 60);

router.post('/register', authLimiter, validateRegister, registerUser);
router.post('/login', authLimiter, validateLogin, loginUser);
router.post('/logout', protect, logoutUser);
router.get('/me', protect, getMe);
router.post('/change-password', protect, changePassword);

// Dummy route for testing role authorization
const { authorize } = require('../middleware/authMiddleware');
router.get('/test-admin', protect, authorize('ADMIN'), (req, res) => res.json({ success: true }));

module.exports = router;
