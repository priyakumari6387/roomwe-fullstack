const prisma = require('../utils/prismaClient');

/**
 * Record an analytics event to PostgreSQL and emit it via Socket.IO
 * @param {string} eventType 
 * @param {object} data - DO NOT INCLUDE SENSITIVE INFO (passwords, JWTs, emails, etc)
 */
const recordEvent = async (eventType, data = {}) => {
  try {
    // 1. Persist to Postgres
    const event = await prisma.analyticsEvent.create({
      data: {
        eventType,
        data
      }
    });

    // 2. Emit to Socket.IO room 'analytics_admin'
    try {
      const { getIo } = require('../socket/socketServer');
      const io = getIo();
      if (io) {
        io.to('analytics_admin').emit('analytics_update', {
          type: eventType,
          event: {
            id: event.id,
            eventType: event.eventType,
            createdAt: event.createdAt,
            // we omit full data sometimes or just pass safe properties.
            // Since we validated data beforehand, we can send it.
            data
          }
        });
      }
    } catch (socketErr) {
      // Ignore if socket.io is not initialized yet (e.g. during testing)
    }

    return event;
  } catch (error) {
    console.error('Failed to record analytics event:', error);
  }
};

module.exports = {
  recordEvent
};
