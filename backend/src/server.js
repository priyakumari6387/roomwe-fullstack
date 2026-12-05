require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { errorHandler, notFoundHandler } = require('./middleware/errorMiddleware');
const healthRoutes = require('./routes/healthRoutes');

const app = express();
// Security middleware
// crossOriginResourcePolicy relaxed so the frontend (other port) can load uploaded images
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// Middleware
app.use(cors());
app.use(express.json()); // Body parser

// Static folders
const path = require('path');
app.use(express.static(path.join(__dirname, '../public')));

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/hostels', require('./routes/hostelRoutes'));
app.use('/api/matches', require('./routes/matchRoutes'));
app.use('/api/matches', require('./routes/matchRequestRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/analytics', require('./analytics/analyticsRoutes'));

// Fallback error handlers
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

let server;
if (require.main === module) {
  server = app.listen(PORT, async () => {
    console.log(`Server is running on port ${PORT}`);
    
    // Initialize Redis
    const { initRedis } = require('./config/redis');
    await initRedis();
  });
  
  // Initialize Socket.io
  const { initSocket } = require('./socket/socketServer');
  initSocket(server);
}

module.exports = app;
