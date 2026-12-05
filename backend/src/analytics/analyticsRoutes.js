const express = require('express');
const {
  getOverview,
  getMatchingAnalytics,
  getHostelAnalytics,
  getChatAnalytics,
  getActivityTimeline
} = require('./analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('ADMIN'));

router.get('/overview', getOverview);
router.get('/matching', getMatchingAnalytics);
router.get('/hostels', getHostelAnalytics);
router.get('/chat', getChatAnalytics);
router.get('/activity', getActivityTimeline);

module.exports = router;
