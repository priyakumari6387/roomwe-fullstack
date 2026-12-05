const prisma = require('../utils/prismaClient');
const { recordEvent } = require('../analytics/analyticsService');

const registerChatHandlers = (io, socket) => {
  const userId = socket.user.id;

  // Join a conversation room
  socket.on('join_conversation', async ({ conversationId }, callback) => {
    try {
      if (!conversationId) {
        if (callback) callback({ success: false, message: 'conversationId required' });
        return;
      }

      // Verify conversation exists and user is part of the ACTIVE match
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: { match: true }
      });

      if (!conversation) {
        if (callback) callback({ success: false, message: 'Conversation not found' });
        return;
      }

      const match = conversation.match;
      if (match.user1Id !== userId && match.user2Id !== userId) {
        if (callback) callback({ success: false, message: 'Not authorized to join this conversation' });
        return;
      }

      if (match.status !== 'ACTIVE') {
        if (callback) callback({ success: false, message: 'Match is no longer active' });
        return;
      }

      // Join the socket room
      socket.join(`conv_${conversationId}`);
      if (callback) callback({ success: true, message: 'Joined conversation' });
    } catch (error) {
      console.error('Join conversation error:', error);
      if (callback) callback({ success: false, message: 'Server error' });
    }
  });

  // Send a message
  socket.on('send_message', async (data, callback) => {
    try {
      const { conversationId, content } = data;

      if (!conversationId || !content || !content.trim()) {
        if (callback) callback({ success: false, message: 'Invalid data' });
        return;
      }

      const trimmedContent = content.trim();
      if (trimmedContent.length > 2000) {
        if (callback) callback({ success: false, message: 'Message too long' });
        return;
      }

      // Verify authorization again
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: { match: true }
      });

      if (!conversation) {
        if (callback) callback({ success: false, message: 'Conversation not found' });
        return;
      }

      const match = conversation.match;
      if (match.user1Id !== userId && match.user2Id !== userId) {
        if (callback) callback({ success: false, message: 'Not authorized' });
        return;
      }

      if (match.status !== 'ACTIVE') {
        if (callback) callback({ success: false, message: 'Match is no longer active' });
        return;
      }

      // Persist message
      const message = await prisma.message.create({
        data: {
          conversationId,
          senderId: userId,
          content: trimmedContent
        }
      });

      // Update conversation updatedAt
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() }
      });

      // Create notification for the receiver
      const receiverId = match.user1Id === userId ? match.user2Id : match.user1Id;
      await prisma.notification.create({
        data: {
          userId: receiverId,
          type: 'NEW_MESSAGE',
          content: JSON.stringify({ message: 'You received a new message', conversationId })
        }
      });

      // Analytics
      await recordEvent('MESSAGE_SENT', { conversationId, senderId: userId });

      // Broadcast to room
      io.to(`conv_${conversationId}`).emit('new_message', message);

      if (callback) callback({ success: true, data: message });
    } catch (error) {
      console.error('Send message error:', error);
      if (callback) callback({ success: false, message: 'Server error' });
    }
  });

  // Typing indicators
  socket.on('typing_start', async ({ conversationId }) => {
    // Basic validation without DB lookup for performance
    if (!conversationId) return;
    socket.to(`conv_${conversationId}`).emit('typing_start', { conversationId, userId });
  });

  socket.on('typing_stop', async ({ conversationId }) => {
    if (!conversationId) return;
    socket.to(`conv_${conversationId}`).emit('typing_stop', { conversationId, userId });
  });

  // Mark message as read
  socket.on('message_read', async ({ messageId }, callback) => {
    try {
      const message = await prisma.message.findUnique({
        where: { id: messageId },
        include: { conversation: { include: { match: true } } }
      });

      if (!message) {
        if (callback) callback({ success: false, message: 'Message not found' });
        return;
      }

      const match = message.conversation.match;
      if (match.user1Id !== userId && match.user2Id !== userId) {
        if (callback) callback({ success: false, message: 'Not authorized' });
        return;
      }

      // Don't mark our own messages as read (it should be the other person marking it)
      if (message.senderId === userId) {
        if (callback) callback({ success: true });
        return;
      }

      const updated = await prisma.message.update({
        where: { id: messageId },
        data: { isRead: true }
      });

      socket.to(`conv_${message.conversationId}`).emit('message_read', { messageId });
      
      if (callback) callback({ success: true, data: updated });
    } catch (error) {
      console.error('Message read error:', error);
      if (callback) callback({ success: false, message: 'Server error' });
    }
  });
};

module.exports = { registerChatHandlers };
