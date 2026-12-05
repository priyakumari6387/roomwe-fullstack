const prisma = require('../utils/prismaClient');
const { recordEvent } = require('../analytics/analyticsService');

// Filter for hiding contact info
const getPublicProfile = (user) => {
  if (!user || !user.studentProfile) return null;
  const { studentProfile } = user;
  
  // Return everything except contact info which normally resides in user model (email, phone, etc.) 
  // User email/password etc are in `user` model. 
  // We'll return just the profile and minimal info.
  return {
    id: user.id,
    name: studentProfile.name,
    age: studentProfile.age,
    gender: studentProfile.gender,
    college: studentProfile.college,
    course: studentProfile.course,
    branch: studentProfile.branch,
    year: studentProfile.year,
    city: studentProfile.city,
    state: studentProfile.state,
    photo: studentProfile.photo,
    goals: studentProfile.goals,
    // email is HIDDEN
  };
};

const getPrivateProfile = (user) => {
  if (!user || !user.studentProfile) return null;
  const { studentProfile } = user;
  
  return {
    id: user.id,
    name: studentProfile.name,
    age: studentProfile.age,
    gender: studentProfile.gender,
    college: studentProfile.college,
    course: studentProfile.course,
    branch: studentProfile.branch,
    year: studentProfile.year,
    city: studentProfile.city,
    state: studentProfile.state,
    photo: studentProfile.photo,
    goals: studentProfile.goals,
    email: user.email // Exposing contact info since it's a mutual match
  };
};

// @desc    Send a match request
// @route   POST /api/matches/request
// @access  Private (STUDENT)
const sendMatchRequest = async (req, res, next) => {
  try {
    const senderId = req.user.id;
    const { receiverId } = req.body;

    if (senderId === receiverId) {
      return res.status(400).json({ success: false, message: 'Cannot send match request to yourself' });
    }

    // Verify sender has profile
    const sender = await prisma.user.findUnique({
      where: { id: senderId },
      include: { studentProfile: true }
    });

    if (!sender.studentProfile) {
      return res.status(403).json({ success: false, message: 'You must complete your profile first' });
    }

    // Verify receiver exists and has profile
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      include: { studentProfile: true }
    });

    if (!receiver || !receiver.studentProfile) {
      return res.status(404).json({ success: false, message: 'Receiver not found or ineligible' });
    }

    // Check if there is already a mutual match
    const existingMatch = await prisma.match.findFirst({
      where: {
        OR: [
          { user1Id: senderId, user2Id: receiverId },
          { user1Id: receiverId, user2Id: senderId }
        ],
        status: 'ACTIVE'
      }
    });

    if (existingMatch) {
      return res.status(409).json({ success: false, message: 'You are already mutually matched with this user' });
    }

    // Check existing request directions
    const existingReq = await prisma.matchRequest.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId }
        ],
        status: { in: ['PENDING', 'ACCEPTED'] }
      }
    });

    if (existingReq) {
      if (existingReq.status === 'ACCEPTED') {
         return res.status(409).json({ success: false, message: 'Already accepted' });
      }
      if (existingReq.senderId === senderId) {
         return res.status(409).json({ success: false, message: 'Request already sent' });
      } else {
         // Receiver already sent a request to sender!
         // We can auto-accept it or just tell the user they have a pending incoming request
         return res.status(409).json({ success: false, message: 'This user already sent you a request. Please accept their request.' });
      }
    }

    // Create request and notification
    const matchRequest = await prisma.$transaction(async (tx) => {
      const req = await tx.matchRequest.create({
        data: { senderId, receiverId, status: 'PENDING' }
      });
      await tx.notification.create({
        data: {
          userId: receiverId,
          type: 'NEW_MATCH_REQUEST',
          content: `You have a new match request from ${sender.studentProfile.name}!`
        }
      });
      return req;
    });

    // Analytics
    await recordEvent('MATCH_REQUEST_SENT', { senderId, receiverId, requestId: matchRequest.id });

    res.status(201).json({ success: true, message: 'Match request sent', data: matchRequest });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all incoming requests
// @route   GET /api/matches/requests/incoming
// @access  Private (STUDENT)
const getIncomingRequests = async (req, res, next) => {
  try {
    const requests = await prisma.matchRequest.findMany({
      where: { receiverId: req.user.id, status: 'PENDING' },
      include: {
        sender: { include: { studentProfile: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Mask contact info
    const masked = requests.map(r => ({
      ...r,
      sender: getPublicProfile(r.sender)
    }));

    res.json({ success: true, count: masked.length, data: masked });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all outgoing requests
// @route   GET /api/matches/requests/outgoing
// @access  Private (STUDENT)
const getOutgoingRequests = async (req, res, next) => {
  try {
    const requests = await prisma.matchRequest.findMany({
      where: { senderId: req.user.id },
      include: {
        receiver: { include: { studentProfile: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const masked = requests.map(r => ({
      ...r,
      receiver: getPublicProfile(r.receiver)
    }));

    res.json({ success: true, count: masked.length, data: masked });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all requests (incoming + outgoing)
// @route   GET /api/matches/requests
// @access  Private (STUDENT)
const getAllRequests = async (req, res, next) => {
  try {
    const incoming = await prisma.matchRequest.findMany({
      where: { receiverId: req.user.id },
      include: { sender: { include: { studentProfile: true } } }
    });
    const outgoing = await prisma.matchRequest.findMany({
      where: { senderId: req.user.id },
      include: { receiver: { include: { studentProfile: true } } }
    });

    res.json({
      success: true,
      data: {
        incoming: incoming.map(r => ({ ...r, sender: getPublicProfile(r.sender) })),
        outgoing: outgoing.map(r => ({ ...r, receiver: getPublicProfile(r.receiver) }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Accept match request
// @route   POST /api/matches/requests/:requestId/accept
// @access  Private (STUDENT)
const acceptMatchRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;

    const request = await prisma.matchRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    if (request.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to accept this request' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Cannot accept request with status ${request.status}` });
    }

    // Atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Update request status
      const updatedReq = await tx.matchRequest.update({
        where: { id: requestId },
        data: { status: 'ACCEPTED' }
      });

      // 2. Create mutual match
      const match = await tx.match.create({
        data: {
          user1Id: request.senderId,
          user2Id: request.receiverId,
          score: 100, 
          status: 'ACTIVE'
        }
      });

      // 3. Create conversation
      await tx.conversation.create({
        data: {
          matchId: match.id
        }
      });

      // 4. Create Notification
      const receiverProfile = await tx.studentProfile.findUnique({ where: { userId: req.user.id } });
      await tx.notification.create({
        data: {
          userId: request.senderId,
          type: 'MATCH_ACCEPTED',
          content: `${receiverProfile?.name || 'Your match'} accepted your match request! You can now chat.`
        }
      });

      return { updatedReq, match };
    });

    // Analytics
    await recordEvent('MATCH_REQUEST_ACCEPTED', { requestId, receiverId: req.user.id });
    await recordEvent('MUTUAL_MATCH_CREATED', { matchId: result.match.id });

    res.json({ success: true, message: 'Match request accepted', data: result.match });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject match request
// @route   POST /api/matches/requests/:requestId/reject
// @access  Private (STUDENT)
const rejectMatchRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;

    const request = await prisma.matchRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    if (request.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to reject this request' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Cannot reject request with status ${request.status}` });
    }

    const updatedReq = await prisma.matchRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' }
    });

    // Analytics
    await recordEvent('MATCH_REQUEST_REJECTED', { requestId, receiverId: req.user.id });

    res.json({ success: true, message: 'Match request rejected', data: updatedReq });
  } catch (error) {
    next(error);
  }
};

// @desc    Get mutual matches
// @route   GET /api/matches/mutual
// @access  Private (STUDENT)
const getMutualMatches = async (req, res, next) => {
  try {
    const matches = await prisma.match.findMany({
      where: {
        OR: [
          { user1Id: req.user.id },
          { user2Id: req.user.id }
        ],
        status: 'ACTIVE'
      },
      include: {
        user1: { include: { studentProfile: true } },
        user2: { include: { studentProfile: true } }
      }
    });

    const formattedMatches = matches.map(m => {
      // Determine who the other person is
      const otherUser = m.user1Id === req.user.id ? m.user2 : m.user1;
      return {
        id: m.id,
        score: m.score,
        status: m.status,
        createdAt: m.createdAt,
        // Since it's a mutual match, reveal private info
        roommate: getPrivateProfile(otherUser)
      };
    });

    res.json({ success: true, count: formattedMatches.length, data: formattedMatches });
  } catch (error) {
    next(error);
  }
};

// @desc    Get match details
// @route   GET /api/matches/:matchId
// @access  Private (STUDENT)
const getMatchById = async (req, res, next) => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: req.params.matchId },
      include: {
        user1: { include: { studentProfile: true } },
        user2: { include: { studentProfile: true } }
      }
    });

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    if (match.user1Id !== req.user.id && match.user2Id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this match' });
    }

    const otherUser = match.user1Id === req.user.id ? match.user2 : match.user1;

    res.json({
      success: true,
      data: {
        id: match.id,
        score: match.score,
        status: match.status,
        createdAt: match.createdAt,
        roommate: getPrivateProfile(otherUser)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMatchRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getAllRequests,
  acceptMatchRequest,
  rejectMatchRequest,
  getMutualMatches,
  getMatchById
};
