const prisma = require('../utils/prismaClient');

// @desc    Get system-wide overview
// @route   GET /api/analytics/overview
// @access  Private (ADMIN)
const getOverview = async (req, res, next) => {
  try {
    const { getCache, setCache } = require('../services/cacheService');
    const cacheKey = 'roomwe:analytics:overview';
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const totalStudents = await prisma.user.count({ where: { role: 'STUDENT' } });
    const totalHostels = await prisma.hostel.count();
    const totalRooms = await prisma.room.count();
    
    // Available beds across all rooms
    const rooms = await prisma.room.findMany({ select: { availableBeds: true } });
    const availableBeds = rooms.reduce((acc, curr) => acc + curr.availableBeds, 0);

    const requests = await prisma.matchRequest.count();
    const acceptedRequests = await prisma.matchRequest.count({ where: { status: 'ACCEPTED' } });
    const rejectedRequests = await prisma.matchRequest.count({ where: { status: 'REJECTED' } });
    const mutualMatches = await prisma.match.count({ where: { status: 'ACTIVE' } });
    
    const conversations = await prisma.conversation.count();
    const messages = await prisma.message.count();

    const responseData = {
      success: true,
      data: {
        students: {
          total: totalStudents
        },
        hostels: {
          total: totalHostels
        },
        rooms: {
          total: totalRooms,
          availableBeds
        },
        matching: {
          requests,
          accepted: acceptedRequests,
          rejected: rejectedRequests,
          mutualMatches
        },
        chat: {
          conversations,
          messages
        }
      }
    };
    await setCache(cacheKey, responseData, 60); // Cache for 1 minute
    res.json(responseData);
  } catch (error) {
    next(error);
  }
};

// @desc    Get matching specific analytics
// @route   GET /api/analytics/matching
// @access  Private (ADMIN)
const getMatchingAnalytics = async (req, res, next) => {
  try {
    const totalRequests = await prisma.matchRequest.count();
    const pendingRequests = await prisma.matchRequest.count({ where: { status: 'PENDING' } });
    const acceptedRequests = await prisma.matchRequest.count({ where: { status: 'ACCEPTED' } });
    const rejectedRequests = await prisma.matchRequest.count({ where: { status: 'REJECTED' } });
    const mutualMatches = await prisma.match.count();

    const acceptanceRate = totalRequests > 0 ? (acceptedRequests / totalRequests) * 100 : 0;
    const rejectionRate = totalRequests > 0 ? (rejectedRequests / totalRequests) * 100 : 0;

    const matches = await prisma.match.aggregate({
      _avg: {
        score: true
      }
    });

    res.json({
      success: true,
      data: {
        totalRequests,
        pendingRequests,
        acceptedRequests,
        rejectedRequests,
        mutualMatches,
        acceptanceRate: Math.round(acceptanceRate),
        rejectionRate: Math.round(rejectionRate),
        averageScore: matches._avg.score ? Math.round(matches._avg.score) : 0
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get hostel analytics
// @route   GET /api/analytics/hostels
// @access  Private (ADMIN)
const getHostelAnalytics = async (req, res, next) => {
  try {
    const totalHostels = await prisma.hostel.count();
    const rooms = await prisma.room.findMany();
    
    let totalRooms = rooms.length;
    let totalBeds = 0;
    let availableBeds = 0;
    
    rooms.forEach(room => {
      totalBeds += room.totalBeds;
      availableBeds += room.availableBeds;
    });
    
    const occupiedBeds = totalBeds - availableBeds;

    // We can also aggregate by city via raw SQL or pulling small lists, 
    // but for now we keep it simple to avoid large memory operations.
    const hostelsByCity = await prisma.hostel.groupBy({
      by: ['city'],
      _count: {
        id: true
      }
    });

    const roomTypes = await prisma.room.groupBy({
      by: ['roomType'],
      _count: {
        id: true
      }
    });

    res.json({
      success: true,
      data: {
        totalHostels,
        totalRooms,
        totalBeds,
        availableBeds,
        occupiedBeds,
        hostelsByCity: hostelsByCity.map(h => ({ city: h.city, count: h._count.id })),
        roomTypes: roomTypes.map(r => ({ type: r.roomType, count: r._count.id }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get chat analytics
// @route   GET /api/analytics/chat
// @access  Private (ADMIN)
const getChatAnalytics = async (req, res, next) => {
  try {
    const totalConversations = await prisma.conversation.count();
    const totalMessages = await prisma.message.count();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thisWeek = new Date();
    thisWeek.setDate(today.getDate() - 7);

    const messagesToday = await prisma.message.count({
      where: { createdAt: { gte: today } }
    });

    const messagesThisWeek = await prisma.message.count({
      where: { createdAt: { gte: thisWeek } }
    });

    res.json({
      success: true,
      data: {
        totalConversations,
        totalMessages,
        messagesToday,
        messagesThisWeek
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get activity timeline
// @route   GET /api/analytics/activity
// @access  Private (ADMIN)
const getActivityTimeline = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const events = await prisma.analyticsEvent.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    });
    
    const total = await prisma.analyticsEvent.count();

    res.json({
      success: true,
      count: events.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: events
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getMatchingAnalytics,
  getHostelAnalytics,
  getChatAnalytics,
  getActivityTimeline
};
