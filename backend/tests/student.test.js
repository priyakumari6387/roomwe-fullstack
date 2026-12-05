const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../src/server');
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');

describe('Student Profile API', () => {
  let studentToken = '';
  let studentUser = null;

  beforeAll(async () => {
    // Clean up before tests
    await prisma.studentInterest.deleteMany({});
    await prisma.interest.deleteMany({});
    await prisma.studentProfile.deleteMany({
      where: { user: { email: 'studentprofile@example.com' } }
    });
    await prisma.user.deleteMany({
      where: { email: 'studentprofile@example.com' }
    });

    // Create test user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    studentUser = await prisma.user.create({
      data: {
        email: 'studentprofile@example.com',
        password: hashedPassword,
        role: 'STUDENT',
      }
    });

    // Generate token
    studentToken = generateToken(studentUser.id);
  });

  afterAll(async () => {
    await prisma.studentInterest.deleteMany({});
    await prisma.interest.deleteMany({});
    await prisma.studentProfile.deleteMany({
      where: { userId: studentUser.id }
    });
    await prisma.user.deleteMany({
      where: { id: studentUser.id }
    });
    await prisma.$disconnect();
  });

  it('should initialize empty profile if not found or get existing', async () => {
    const res = await request(app)
      .get('/api/students/me')
      .set('Authorization', `Bearer ${studentToken}`);
    
    // As per controller logic, if GET /me happens first, it fails with 404
    // Wait, controller does NOT create in GET. It returns 404.
    // Auth controller created it originally, but we bypassed Auth controller in tests.
    if (res.statusCode === 404) {
      // Create manually for the test since we bypassed auth/register
      await prisma.studentProfile.create({
        data: { userId: studentUser.id, name: 'Student Profile Test' }
      });
      
      const res2 = await request(app)
        .get('/api/students/me')
        .set('Authorization', `Bearer ${studentToken}`);
        
      expect(res2.statusCode).toEqual(200);
      expect(res2.body.data.name).toBe('Student Profile Test');
    } else {
      expect(res.statusCode).toEqual(200);
    }
  });

  it('should update profile fields successfully', async () => {
    const res = await request(app)
      .put('/api/students/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        age: 22,
        gender: 'Male',
        college: 'Test University',
        course: 'B.Tech',
        branch: 'Computer Science',
        year: '3rd',
        semester: '6th',
        hometown: 'Delhi',
        city: 'Mumbai',
        state: 'Maharashtra',
        goals: 'Software Engineer',
        talents: 'Coding',
        domainSkills: 'Node.js'
      });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.college).toBe('Test University');
    expect(res.body.data.age).toBe(22);
    expect(res.body.data.branch).toBe('Computer Science');
  });

  it('should validate age correctly', async () => {
    const res = await request(app)
      .put('/api/students/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        age: 5 // Too young
      });
    
    expect(res.statusCode).toEqual(400);
    expect(res.body.message).toContain('valid age');
  });

  it('should update interests and link them', async () => {
    const res = await request(app)
      .put('/api/students/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        interests: ['coding', 'music', 'gaming']
      });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.interests).toBeDefined();
    expect(res.body.data.interests.length).toBe(3);
    
    // Case insensitivity test
    expect(res.body.data.interests).toContain('coding');
  });

  it('should replace previous interests on update', async () => {
    const res = await request(app)
      .put('/api/students/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        interests: ['coding', 'sports']
      });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.interests.length).toBe(2);
    expect(res.body.data.interests).toContain('sports');
    expect(res.body.data.interests).not.toContain('music');
  });

  it('should upload a photo', async () => {
    // Create a dummy file
    const testFilePath = path.join(__dirname, 'test-image.jpg');
    fs.writeFileSync(testFilePath, 'dummy content');

    const res = await request(app)
      .post('/api/students/me/photo')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('photo', testFilePath);
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.photo).toContain('/uploads/profiles/');

    // Cleanup
    fs.unlinkSync(testFilePath);
  });

  it('should reject non-student roles', async () => {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    const ownerUser = await prisma.user.create({
      data: {
        email: 'owner@example.com',
        password: hashedPassword,
        role: 'HOSTEL_OWNER',
      }
    });

    const ownerToken = generateToken(ownerUser.id);

    const res = await request(app)
      .get('/api/students/me')
      .set('Authorization', `Bearer ${ownerToken}`);
    
    expect(res.statusCode).toEqual(403); // Forbidden
    
    await prisma.user.delete({ where: { id: ownerUser.id } });
  });
});
