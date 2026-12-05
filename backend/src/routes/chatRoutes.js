const express = require('express');
const {
  createOrGetConversation,
  getConversations,
  getConversationById,
  getMessages,
  sendMessage,
  markConversationAsRead
} = require('../controllers/chatController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { rateLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('STUDENT'));

// Rate limit: max 120 messages per minute
const messageLimiter = rateLimiter('rate_limit:message', 120, 60);

router.get('/conversations', getConversations);
router.post('/conversations', createOrGetConversation);
router.get('/conversations/:conversationId', getConversationById);
router.get('/conversations/:conversationId/messages', getMessages);
router.post('/conversations/:conversationId/messages', messageLimiter, sendMessage);
router.post('/conversations/:conversationId/read', markConversationAsRead);

module.exports = router;
