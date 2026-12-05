const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');

describe('Chat and Notifications API', () => {
  let studentA_token, studentA_id;
  let studentB_token, studentB_id;
  let studentC_token, studentC_id;
  let matchId, conversationId;
  let messageId;

  beforeAll(async () => {
    await prisma.notification.deleteMany({});
    await prisma.message.deleteMany({});
    await prisma.conversation.deleteMany({});
    await prisma.matchRequest.deleteMany({});
    await prisma.match.deleteMany({});
    await prisma.studentProfile.deleteMany({});
    await prisma.user.deleteMany({});

    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('password', salt);

    const createStudent = async (email, name) => {
      const user = await prisma.user.create({ data: { email, password, role: 'STUDENT' } });
      await prisma.studentProfile.create({ data: { userId: user.id, name } });
      return { id: user.id, token: generateToken(user.id) };
    };

    const sA = await createStudent('a_chat@match.com', 'Student A');
    studentA_id = sA.id;
    studentA_token = sA.token;

    const sB = await createStudent('b_chat@match.com', 'Student B');
    studentB_id = sB.id;
    studentB_token = sB.token;

    const sC = await createStudent('c_chat@match.com', 'Student C');
    studentC_id = sC.id;
    studentC_token = sC.token;

    // Create an active match between A and B
    const match = await prisma.match.create({
      data: {
        user1Id: studentA_id,
        user2Id: studentB_id,
        score: 95,
        status: 'ACTIVE'
      }
    });
    matchId = match.id;

    // A pending request for B and C
    await prisma.matchRequest.create({
      data: {
        senderId: studentC_id,
        receiverId: studentB_id,
        status: 'PENDING'
      }
    });
  });

  afterAll(async () => {
    await prisma.notification.deleteMany({});
    await prisma.message.deleteMany({});
    await prisma.conversation.deleteMany({});
    await prisma.matchRequest.deleteMany({});
    await prisma.match.deleteMany({});
    await prisma.studentProfile.deleteMany({});
    await prisma.user.deleteMany({ where: { role: 'STUDENT' } });
    await prisma.$disconnect();
  });

  // CHAT TESTS

  it('Unmatched user (C) cannot create or get conversation', async () => {
    const res = await request(app)
      .post('/api/chat/conversations')
      .set('Authorization', `Bearer ${studentC_token}`)
      .send({ matchId });
    expect(res.statusCode).toBe(403);
    expect(res.body.message).toContain('Not authorized');
  });

  it('Active matched user (A) can create conversation', async () => {
    const res = await request(app)
      .post('/api/chat/conversations')
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ matchId });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    conversationId = res.body.data.id;
  });

  it('Active matched user (B) getting conversation returns same conversation', async () => {
    const res = await request(app)
      .post('/api/chat/conversations')
      .set('Authorization', `Bearer ${studentB_token}`)
      .send({ matchId });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.id).toBe(conversationId);
  });

  it('User (C) cannot access conversation details', async () => {
    const res = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set('Authorization', `Bearer ${studentC_token}`);
    expect(res.statusCode).toBe(403);
  });

  it('User (A) can fetch their conversation list', async () => {
    const res = await request(app)
      .get('/api/chat/conversations')
      .set('Authorization', `Bearer ${studentA_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].id).toBe(conversationId);
    expect(res.body.data[0].roommate.email).toBe('b_chat@match.com');
  });

  it('User (A) can send a message', async () => {
    const res = await request(app)
      .post(`/api/chat/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ content: 'Hello Student B!' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.content).toBe('Hello Student B!');
    messageId = res.body.data.id;
  });

  it('User (B) can fetch paginated message history', async () => {
    const res = await request(app)
      .get(`/api/chat/conversations/${conversationId}/messages?page=1&limit=10`)
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].content).toBe('Hello Student B!');
  });

  it('User (C) cannot send message to A/B conversation', async () => {
    const res = await request(app)
      .post(`/api/chat/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${studentC_token}`)
      .send({ content: 'I am a hacker!' });
    expect(res.statusCode).toBe(403);
  });

  it('Rejects empty messages', async () => {
    const res = await request(app)
      .post(`/api/chat/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ content: '   ' });
    expect(res.statusCode).toBe(400);
  });

  it('Rejects oversized messages', async () => {
    const oversized = 'A'.repeat(2001);
    const res = await request(app)
      .post(`/api/chat/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ content: oversized });
    expect(res.statusCode).toBe(400);
  });

  // NOTIFICATION TESTS

  it('New message creates notification for B', async () => {
    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);
    const hasMsgNotification = res.body.data.some(n => n.type === 'NEW_MESSAGE');
    expect(hasMsgNotification).toBe(true);
  });

  it('User cannot access another user notifications', async () => {
    // We already fetch via req.user.id implicitly, just verify A doesnt see B's notification
    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentA_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(0); // A didn't receive any notifications in this block
  });

  it('Unread notification count is correct', async () => {
    const res = await request(app)
      .get('/api/notifications/unread')
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBeGreaterThan(0);
  });

  it('Mark notification as read works', async () => {
    const unreadRes = await request(app)
      .get('/api/notifications/unread')
      .set('Authorization', `Bearer ${studentB_token}`);
    const notificationId = unreadRes.body.data[0].id;

    const res = await request(app)
      .post(`/api/notifications/${notificationId}/read`)
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.isRead).toBe(true);
  });

  it('Mark all notifications as read works', async () => {
    const res = await request(app)
      .post('/api/notifications/read-all')
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);

    const check = await request(app)
      .get('/api/notifications/unread')
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(check.body.count).toBe(0);
  });
});
