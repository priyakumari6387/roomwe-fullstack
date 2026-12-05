const jwt = require('jsonwebtoken');
const prisma = require('../utils/prismaClient');

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, role: true }
    });

    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }
    
    if (user.role !== 'STUDENT' && user.role !== 'ADMIN') {
      return next(new Error('Authentication error: Only students and admins can access chat/analytics'));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error: Invalid token'));
  }
};

module.exports = { socketAuthMiddleware };
