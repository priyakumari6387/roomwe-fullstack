require('dotenv').config();
const request = require('supertest');
const app = require('../src/server'); // Just require app, we don't need server to listen because supertest does it
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');

let adminToken;
let studentToken;
let adminId;
let studentId;

beforeAll(async () => {
  // Clear DB
  await prisma.analyticsEvent.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.match.deleteMany();
  await prisma.matchRequest.deleteMany();
  await prisma.hostelAmenity.deleteMany();
  await prisma.room.deleteMany();
  await prisma.hostel.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();

  // Create ADMIN
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('password123', salt);
  const admin = await prisma.user.create({
    data: {
      email: 'admin_test@test.com',
      password: hashedPassword,
      role: 'ADMIN'
    }
  });
  adminId = admin.id;
  adminToken = generateToken(adminId);

  // Create STUDENT
  const student = await prisma.user.create({
    data: {
      email: 'student_test@test.com',
      password: hashedPassword,
      role: 'STUDENT'
    }
  });
  studentId = student.id;
  studentToken = generateToken(studentId);

  // Trigger an event manually to ensure something is in the DB
  const { recordEvent } = require('../src/analytics/analyticsService');
  await recordEvent('SYSTEM_TEST', { test: true });
});

afterAll(async () => {
  await prisma.analyticsEvent.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.match.deleteMany();
  await prisma.matchRequest.deleteMany();
  await prisma.hostelAmenity.deleteMany();
  await prisma.room.deleteMany();
  await prisma.hostel.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

describe('Analytics APIs', () => {
  it('Student cannot access overview analytics (ADMIN only)', async () => {
    const res = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('Admin can access overview analytics', async () => {
    const res = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.students.total).toBe(1); // 1 student created above
    expect(res.body.data.hostels.total).toBe(0);
  });

  it('Admin can access matching analytics', async () => {
    const res = await request(app)
      .get('/api/analytics/matching')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totalRequests');
  });

  it('Admin can access hostel analytics', async () => {
    const res = await request(app)
      .get('/api/analytics/hostels')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totalHostels');
  });

  it('Admin can access chat analytics', async () => {
    const res = await request(app)
      .get('/api/analytics/chat')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totalConversations');
  });

  it('Admin can access activity timeline', async () => {
    const res = await request(app)
      .get('/api/analytics/activity')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].eventType).toBe('SYSTEM_TEST');
  });

  it('Analytics event is automatically created on Login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student_test@test.com', password: 'password123' });
    
    expect(res.status).toBe(200);

    const events = await prisma.analyticsEvent.findMany({
      where: { eventType: 'USER_LOGIN' }
    });
    expect(events.length).toBe(1);
    expect(events[0].data.userId).toBe(studentId);
  });
});
