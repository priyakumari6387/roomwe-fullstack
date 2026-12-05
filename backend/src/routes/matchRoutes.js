const express = require('express');
const { getRecommendations, calculateExactMatch } = require('../controllers/matchController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// All match routes are for students only
router.use(protect);
router.use(authorize('STUDENT'));

router.get('/recommendations', getRecommendations);
router.post('/calculate', calculateExactMatch);

module.exports = router;
