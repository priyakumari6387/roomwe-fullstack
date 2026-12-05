const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');

describe('Student Preferences API', () => {
  let studentToken = '';
  let studentUser = null;

  beforeAll(async () => {
    // Clean test data
    await prisma.studentPreference.deleteMany({
      where: {
        user: {
          email: 'preference-test@example.com'
        }
      }
    });

    await prisma.user.deleteMany({
      where: {
        email: 'preference-test@example.com'
      }
    });

    const hashedPassword = await bcrypt.hash('password123', 10);

    studentUser = await prisma.user.create({
      data: {
        email: 'preference-test@example.com',
        password: hashedPassword,
        role: 'STUDENT'
      }
    });

    studentToken = generateToken(studentUser.id);
  });

  afterAll(async () => {
    await prisma.studentPreference.deleteMany({
      where: {
        userId: studentUser.id
      }
    });

    await prisma.user.delete({
      where: {
        id: studentUser.id
      }
    });

    await prisma.$disconnect();
  });

  // 1. GET preferences when no preference exists
  it('should return 404 when preferences do not exist', async () => {
    const res = await request(app)
      .get('/api/students/me/preferences')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  // 2. PUT should create preferences
  it('should create student preferences successfully', async () => {
    const res = await request(app)
      .put('/api/students/me/preferences')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        food: 'vegetarian',
        sleep: 'night-owl',
        lifestyle: 'balanced',
        cleanliness: 'high',
        noise: 'medium',
        roomType: 'double',
        budgetMin: 5000,
        budgetMax: 10000,
        state: 'Delhi',
        city: 'Delhi',
        area: 'Central Delhi',
        floor: 'any'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.food).toBe('vegetarian');
    expect(res.body.data.roomType).toBe('double');
    expect(res.body.data.budgetMin).toBe(5000);
    expect(res.body.data.budgetMax).toBe(10000);
  });

  // 3. GET should return saved preferences
  it('should return saved preferences', async () => {
    const res = await request(app)
      .get('/api/students/me/preferences')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.food).toBe('vegetarian');
    expect(res.body.data.sleep).toBe('night-owl');
    expect(res.body.data.city).toBe('Delhi');
  });

  // 4. PUT should update existing preferences
  it('should update existing preferences successfully', async () => {
    const res = await request(app)
      .put('/api/students/me/preferences')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        food: 'non-vegetarian',
        sleep: 'early-sleeper',
        lifestyle: 'social',
        cleanliness: 'medium',
        noise: 'low',
        roomType: 'single',
        budgetMin: 6000,
        budgetMax: 12000,
        state: 'Uttarakhand',
        city: 'Roorkee',
        area: 'Civil Lines',
        floor: '1'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.food).toBe('non-vegetarian');
    expect(res.body.data.sleep).toBe('early-sleeper');
    expect(res.body.data.roomType).toBe('single');
    expect(res.body.data.budgetMin).toBe(6000);
    expect(res.body.data.budgetMax).toBe(12000);
  });

  // 5. Invalid budget should be rejected
  it('should reject invalid budget range', async () => {
    const res = await request(app)
      .put('/api/students/me/preferences')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        budgetMin: 15000,
        budgetMax: 5000
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain(
      'budgetMin cannot be greater than budgetMax'
    );
  });

  // 6. Unauthenticated GET
  it('should reject unauthenticated GET request', async () => {
    const res = await request(app)
      .get('/api/students/me/preferences');

    expect(res.statusCode).toBe(401);
  });

  // 7. Unauthenticated PUT
  it('should reject unauthenticated PUT request', async () => {
    const res = await request(app)
      .put('/api/students/me/preferences')
      .send({
        food: 'vegetarian'
      });

    expect(res.statusCode).toBe(401);
  });

  // 8. Non-student role should be rejected
  it('should reject non-student roles', async () => {
    const hashedPassword = await bcrypt.hash('password123', 10);

    const ownerUser = await prisma.user.create({
      data: {
        email: 'preference-owner@example.com',
        password: hashedPassword,
        role: 'HOSTEL_OWNER'
      }
    });

    const ownerToken = generateToken(ownerUser.id);

    const res = await request(app)
      .get('/api/students/me/preferences')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.statusCode).toBe(403);

    await prisma.user.delete({
      where: {
        id: ownerUser.id
      }
    });
  });

  // 9. Verify persistence after update
  it('should persist updated preferences in database', async () => {
    const preference = await prisma.studentPreference.findUnique({
      where: {
        userId: studentUser.id
      }
    });

    expect(preference).not.toBeNull();
    expect(preference.food).toBe('non-vegetarian');
    expect(preference.sleep).toBe('early-sleeper');
    expect(preference.budgetMin).toBe(6000);
    expect(preference.budgetMax).toBe(12000);
  });
});
