const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');

describe('Hostels and Rooms API', () => {
  let ownerToken = '';
  let studentToken = '';
  let adminToken = '';
  
  let ownerUser, studentUser, adminUser;
  let hostelId = '';
  let roomId = '';

  beforeAll(async () => {
    // Cleanup DB
    await prisma.room.deleteMany({});
    await prisma.hostelAmenity.deleteMany({});
    await prisma.hostel.deleteMany({});
    await prisma.amenity.deleteMany({});
    await prisma.user.deleteMany({});

    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('password', salt);

    // Create owner
    ownerUser = await prisma.user.create({
      data: { email: 'owner@hostel.com', password, role: 'HOSTEL_OWNER' }
    });
    ownerToken = generateToken(ownerUser.id);

    // Create student
    studentUser = await prisma.user.create({
      data: { email: 'student@hostel.com', password, role: 'STUDENT' }
    });
    studentToken = generateToken(studentUser.id);

    // Create admin
    adminUser = await prisma.user.create({
      data: { email: 'admin@hostel.com', password, role: 'ADMIN' }
    });
    adminToken = generateToken(adminUser.id);
  });

  afterAll(async () => {
    await prisma.matchRequest.deleteMany({});
    await prisma.match.deleteMany({});
    await prisma.room.deleteMany({});
    await prisma.hostelAmenity.deleteMany({});
    await prisma.hostel.deleteMany({});
    await prisma.amenity.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  // HOSTEL CREATION
  it('should prevent student from creating a hostel', async () => {
    const res = await request(app)
      .post('/api/hostels')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Test', address: '123', city: 'Pune', state: 'MH' });
    expect(res.statusCode).toEqual(403);
  });

  it('should allow owner to create a hostel with amenities', async () => {
    const res = await request(app)
      .post('/api/hostels')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Cozy PG',
        address: '123 Main St',
        city: 'Pune',
        state: 'Maharashtra',
        amenities: ['wifi', 'ac']
      });
    
    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Cozy PG');
    expect(res.body.data.amenities.length).toBe(2);
    hostelId = res.body.data.id;
  });

  // HOSTEL UPDATES & AUTHORIZATION
  it('should prevent another user from updating owner\'s hostel', async () => {
    // Another owner
    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('password', salt);
    const ownerUser2 = await prisma.user.create({
      data: { email: 'owner2@hostel.com', password, role: 'HOSTEL_OWNER' }
    });
    const ownerToken2 = generateToken(ownerUser2.id);

    const res = await request(app)
      .put(`/api/hostels/${hostelId}`)
      .set('Authorization', `Bearer ${ownerToken2}`)
      .send({ name: 'Hacked PG' });
    
    expect(res.statusCode).toEqual(403);
  });

  it('should allow admin to update any hostel', async () => {
    const res = await request(app)
      .put(`/api/hostels/${hostelId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ rent: 5000 });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.rent).toBe(5000);
  });

  // ROOMS
  it('should validate room creation payloads', async () => {
    const res = await request(app)
      .post(`/api/hostels/${hostelId}/rooms`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        roomNumber: '101',
        roomType: 'invalid', // should fail
        price: -100, // should fail
        totalBeds: 0, // should fail
        availableBeds: 1
      });
    
    expect(res.statusCode).toEqual(400);
  });

  it('should allow owner to add a valid room', async () => {
    const res = await request(app)
      .post(`/api/hostels/${hostelId}/rooms`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        roomNumber: '101',
        roomType: 'single',
        price: 3000,
        totalBeds: 1,
        availableBeds: 1
      });
    
    expect(res.statusCode).toEqual(201);
    roomId = res.body.data.id;
  });

  it('should prevent available beds exceeding total beds on room update', async () => {
    const res = await request(app)
      .put(`/api/hostels/${hostelId}/rooms/${roomId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        availableBeds: 5
      });
    
    expect(res.statusCode).toEqual(400);
    expect(res.body.message).toContain('Available beds cannot exceed');
  });

  // LISTING & FILTERING
  it('should allow public/student to list hostels', async () => {
    const res = await request(app)
      .get('/api/hostels');
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].rooms).toBeDefined();
  });

  it('should filter hostels by city and amenities', async () => {
    const res = await request(app)
      .get('/api/hostels?city=Pune&amenities=wifi');
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].city).toBe('Pune');
  });

  it('should filter hostels by room availability and price', async () => {
    const res = await request(app)
      .get('/api/hostels?minPrice=2000&maxPrice=4000&available=true');
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.length).toBe(1);
  });

  it('should get hostel details by ID', async () => {
    const res = await request(app)
      .get(`/api/hostels/${hostelId}`);
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.name).toBe('Cozy PG');
    expect(res.body.data.amenities).toContain('wifi');
    expect(res.body.data.rooms.length).toBe(1);
  });

});
