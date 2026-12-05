const express = require('express');
const {
  sendMatchRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getAllRequests,
  acceptMatchRequest,
  rejectMatchRequest,
  getMutualMatches,
  getMatchById
} = require('../controllers/matchRequestController');
const { validateMatchRequest } = require('../validators/matchRequestValidators');
const { protect, authorize } = require('../middleware/authMiddleware');
const { rateLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('STUDENT'));

// Mutual matches
router.get('/mutual', getMutualMatches);

// Rate limit: max 30 match requests per minute
const matchRequestLimiter = rateLimiter('rate_limit:match_request', 30, 60);

// Requests
router.post('/request', matchRequestLimiter, validateMatchRequest, sendMatchRequest);
router.get('/requests', getAllRequests);
router.get('/requests/incoming', getIncomingRequests);
router.get('/requests/outgoing', getOutgoingRequests);
router.post('/requests/:requestId/accept', acceptMatchRequest);
router.post('/requests/:requestId/reject', rejectMatchRequest);

// Details (must be at the bottom to prevent catching /mutual or /requests)
router.get('/:matchId', getMatchById);

module.exports = router;
