const { Server } = require('socket.io');
const { socketAuthMiddleware } = require('./socketAuth');
const { registerChatHandlers } = require('./chatHandlers');

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  // Authentication middleware
  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} (User: ${socket.user.id})`);

    // If admin, join analytics_admin room automatically
    if (socket.user.role === 'ADMIN') {
      socket.join('analytics_admin');
      console.log(`Socket joined analytics_admin: ${socket.id}`);
    }

    // Register handlers
    registerChatHandlers(io, socket);

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIo = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

module.exports = {
  initSocket,
  getIo
};
