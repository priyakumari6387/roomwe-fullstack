const prisma = require('../utils/prismaClient');
const { recordEvent } = require('../analytics/analyticsService');

// @desc    Get/Create conversation for current user's ACTIVE match
// @route   POST /api/chat/conversations
// @access  Private (STUDENT)
const createOrGetConversation = async (req, res, next) => {
  try {
    const { matchId } = req.body;
    if (!matchId) return res.status(400).json({ success: false, message: 'Please provide matchId' });

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) return res.status(404).json({ success: false, message: 'Match not found' });
    
    if (match.user1Id !== req.user.id && match.user2Id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized for this match' });
    }

    if (match.status !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Match is not ACTIVE' });
    }

    // Try finding existing conversation
    let conversation = await prisma.conversation.findUnique({ where: { matchId: match.id } });
    if (!conversation) {
      conversation = await prisma.conversation.create({ data: { matchId: match.id } });
      await recordEvent('CONVERSATION_CREATED', { matchId: match.id, conversationId: conversation.id });
    }

    res.status(200).json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all conversations for current user
// @route   GET /api/chat/conversations
// @access  Private (STUDENT)
const getConversations = async (req, res, next) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        match: {
          OR: [{ user1Id: req.user.id }, { user2Id: req.user.id }],
          status: 'ACTIVE'
        }
      },
      include: {
        match: {
          include: {
            user1: { select: { id: true, email: true, studentProfile: { select: { name: true, photo: true } } } },
            user2: { select: { id: true, email: true, studentProfile: { select: { name: true, photo: true } } } }
          }
        },
        // get the latest message
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    const unreadGroups = conversations.length
      ? await prisma.message.groupBy({
          by: ['conversationId'],
          where: {
            conversationId: { in: conversations.map(c => c.id) },
            senderId: { not: req.user.id },
            isRead: false
          },
          _count: { id: true }
        })
      : [];
    const unreadMap = Object.fromEntries(unreadGroups.map(g => [g.conversationId, g._count.id]));

    const formatted = conversations.map(c => {
      const otherUser = c.match.user1Id === req.user.id ? c.match.user2 : c.match.user1;
      return {
        id: c.id,
        matchId: c.matchId,
        updatedAt: c.updatedAt,
        roommate: otherUser,
        latestMessage: c.messages[0] || null,
        unreadCount: unreadMap[c.id] || 0
      };
    });

    res.json({ success: true, count: formatted.length, data: formatted });
  } catch (error) {
    next(error);
  }
};

// @desc    Get conversation details
// @route   GET /api/chat/conversations/:conversationId
// @access  Private (STUDENT)
const getConversationById = async (req, res, next) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.conversationId },
      include: { match: true }
    });

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
    
    if (conversation.match.user1Id !== req.user.id && conversation.match.user2Id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized for this conversation' });
    }
    
    if (conversation.match.status !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Match is no longer active' });
    }

    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

// @desc    Get paginated messages for a conversation
// @route   GET /api/chat/conversations/:conversationId/messages
// @access  Private (STUDENT)
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { match: true }
    });

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
    
    if (conversation.match.user1Id !== req.user.id && conversation.match.user2Id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' }, // newest first
      skip,
      take: limit
    });
    
    const total = await prisma.message.count({ where: { conversationId } });

    res.json({
      success: true,
      count: messages.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a message via HTTP (Alternative to socket for pure REST)
// @route   POST /api/chat/conversations/:conversationId/messages
// @access  Private (STUDENT)
const sendMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    let { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content cannot be empty' });
    }
    content = content.trim();
    if (content.length > 2000) {
      return res.status(400).json({ success: false, message: 'Message too long' });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { match: true }
    });

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
    
    if (conversation.match.user1Id !== req.user.id && conversation.match.user2Id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    if (conversation.match.status !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Match is no longer active' });
    }

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: req.user.id,
        content
      }
    });
    
    // Update conversation timestamp
    await prisma.conversation.update({
       where: { id: conversationId },
       data: { updatedAt: new Date() }
    });

    // Notify other user
    const receiverId = conversation.match.user1Id === req.user.id ? conversation.match.user2Id : conversation.match.user1Id;
    await prisma.notification.create({
      data: {
        userId: receiverId,
        type: 'NEW_MESSAGE',
        content: JSON.stringify({ message: 'You received a new message', conversationId })
      }
    });

    // Analytics
    await recordEvent('MESSAGE_SENT', { conversationId, senderId: req.user.id });

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all unread messages in a conversation as read
// @route   POST /api/chat/conversations/:conversationId/read
// @access  Private (STUDENT)
const markConversationAsRead = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { match: true }
    });

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });

    if (conversation.match.user1Id !== req.user.id && conversation.match.user2Id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const updated = await prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: req.user.id },
        isRead: false
      },
      data: { isRead: true }
    });

    res.json({ success: true, count: updated.count });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrGetConversation,
  getConversations,
  getConversationById,
  getMessages,
  sendMessage,
  markConversationAsRead
};
