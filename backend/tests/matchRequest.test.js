const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');

describe('Match Request Workflow API', () => {
  let studentA_token, studentA_id;
  let studentB_token, studentB_id;
  let studentC_token, studentC_id;
  let ownerToken, ownerId;
  let reqId;

  beforeAll(async () => {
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

    const sA = await createStudent('a@match.com', 'Student A');
    studentA_id = sA.id;
    studentA_token = sA.token;

    const sB = await createStudent('b@match.com', 'Student B');
    studentB_id = sB.id;
    studentB_token = sB.token;

    const sC = await createStudent('c@match.com', 'Student C');
    studentC_id = sC.id;
    studentC_token = sC.token;

    const ownerUser = await prisma.user.create({ data: { email: 'owner@match.com', password, role: 'HOSTEL_OWNER' } });
    ownerId = ownerUser.id;
    ownerToken = generateToken(ownerId);
  });

  afterAll(async () => {
    await prisma.matchRequest.deleteMany({});
    await prisma.match.deleteMany({});
    await prisma.studentProfile.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  it('should prevent non-student from sending a request', async () => {
    const res = await request(app)
      .post('/api/matches/request')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ receiverId: studentB_id });
    expect(res.statusCode).toBe(403);
  });

  it('should prevent sending a request to oneself', async () => {
    const res = await request(app)
      .post('/api/matches/request')
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ receiverId: studentA_id });
    expect(res.statusCode).toBe(400);
  });

  it('should send a request from A to B', async () => {
    const res = await request(app)
      .post('/api/matches/request')
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ receiverId: studentB_id });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.status).toBe('PENDING');
    reqId = res.body.data.id;
  });

  it('should prevent duplicate pending request from A to B', async () => {
    const res = await request(app)
      .post('/api/matches/request')
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ receiverId: studentB_id });
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toContain('Request already sent');
  });

  it('should handle reverse-direction request from B to A correctly', async () => {
    const res = await request(app)
      .post('/api/matches/request')
      .set('Authorization', `Bearer ${studentB_token}`)
      .send({ receiverId: studentA_id });
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toContain('already sent you a request');
  });

  it('should show request in A\'s outgoing requests and hide contact info', async () => {
    const res = await request(app)
      .get('/api/matches/requests/outgoing')
      .set('Authorization', `Bearer ${studentA_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].receiver.email).toBeUndefined();
  });

  it('should show request in B\'s incoming requests and hide contact info', async () => {
    const res = await request(app)
      .get('/api/matches/requests/incoming')
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].sender.email).toBeUndefined();
  });

  it('should prevent C (unauthorized) from accepting the request', async () => {
    const res = await request(app)
      .post(`/api/matches/requests/${reqId}/accept`)
      .set('Authorization', `Bearer ${studentC_token}`);
    expect(res.statusCode).toBe(403);
  });

  it('should allow B to accept the request', async () => {
    const res = await request(app)
      .post(`/api/matches/requests/${reqId}/accept`)
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.status).toBe('ACTIVE');
  });

  it('should prevent A from sending another request to B after mutual match', async () => {
    const res = await request(app)
      .post('/api/matches/request')
      .set('Authorization', `Bearer ${studentA_token}`)
      .send({ receiverId: studentB_id });
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toContain('mutually matched');
  });

  it('should show mutual match for both A and B and expose contact info', async () => {
    const resA = await request(app).get('/api/matches/mutual').set('Authorization', `Bearer ${studentA_token}`);
    expect(resA.statusCode).toBe(200);
    expect(resA.body.data.length).toBe(1);
    expect(resA.body.data[0].roommate.email).toBe('b@match.com'); // Exposed!

    const resB = await request(app).get('/api/matches/mutual').set('Authorization', `Bearer ${studentB_token}`);
    expect(resB.statusCode).toBe(200);
    expect(resB.body.data.length).toBe(1);
    expect(resB.body.data[0].roommate.email).toBe('a@match.com'); // Exposed!
  });

  it('should allow B to reject C\'s request', async () => {
    const reqC = await request(app)
      .post('/api/matches/request')
      .set('Authorization', `Bearer ${studentC_token}`)
      .send({ receiverId: studentB_id });
    
    const reqIdC = reqC.body.data.id;

    const res = await request(app)
      .post(`/api/matches/requests/${reqIdC}/reject`)
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.status).toBe('REJECTED');
  });

  it('should prevent accepting a rejected request', async () => {
    const reqC = await prisma.matchRequest.findFirst({ where: { senderId: studentC_id } });
    const res = await request(app)
      .post(`/api/matches/requests/${reqC.id}/accept`)
      .set('Authorization', `Bearer ${studentB_token}`);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('Cannot accept');
  });

});
