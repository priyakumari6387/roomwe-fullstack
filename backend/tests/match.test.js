const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');

describe('Matching Engine API', () => {
  let mainStudentToken = '';
  let incompleteStudentToken = '';
  
  let mainStudentId;
  let perfectCandidateId;
  let partialCandidateId;
  let hardRejectCandidateId;
  let incompleteStudentId;

  beforeAll(async () => {
    // Clean up
    await prisma.studentInterest.deleteMany({});
    await prisma.interest.deleteMany({});
    await prisma.studentPreference.deleteMany({});
    await prisma.studentProfile.deleteMany({});
    await prisma.user.deleteMany({ where: { role: 'STUDENT' } });

    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('password', salt);

    const createStudent = async (email, gender, pref, goals, interests) => {
      const user = await prisma.user.create({ data: { email, password, role: 'STUDENT' } });
      
      if (gender) {
        await prisma.studentProfile.create({ data: { userId: user.id, name: email.split('@')[0], gender, goals } });
      }

      if (pref) {
        await prisma.studentPreference.create({ data: { userId: user.id, ...pref } });
      }

      if (interests && interests.length > 0) {
        for (const i of interests) {
          let interest = await prisma.interest.findUnique({ where: { name: i } });
          if (!interest) interest = await prisma.interest.create({ data: { name: i } });
          
          await prisma.studentInterest.create({
            data: { studentId: (await prisma.studentProfile.findUnique({where:{userId:user.id}})).id, interestId: interest.id }
          });
        }
      }

      return user.id;
    };

    // 1. Main Student
    mainStudentId = await createStudent('main@match.com', 'Male', {
      roomType: 'double',
      sleep: 'early-sleeper',
      food: 'vegetarian',
      city: 'Pune',
      area: 'Viman Nagar',
      budgetMin: 3000,
      budgetMax: 7000,
      lifestyle: 'quiet',
      cleanliness: 'high',
      floor: 'any'
    }, 'Software Engineer', ['coding', 'music']);
    mainStudentToken = generateToken(mainStudentId);

    // 2. Perfect Match Candidate
    perfectCandidateId = await createStudent('perfect@match.com', 'Male', {
      roomType: 'double',
      sleep: 'early-sleeper',
      food: 'vegetarian',
      city: 'Pune',
      area: 'Viman Nagar',
      budgetMin: 4000,
      budgetMax: 6000,
      lifestyle: 'quiet',
      cleanliness: 'high',
      floor: 'any'
    }, 'Software Engineer', ['coding', 'music']);

    // 3. Partial Match Candidate
    partialCandidateId = await createStudent('partial@match.com', 'Male', {
      roomType: 'double',
      sleep: 'night-owl', // mismatch (15%)
      food: 'non-vegetarian', // mismatch (10%)
      city: 'Pune', // Match city (6%)
      area: 'Kalyani Nagar', // mismatch area (4%)
      budgetMin: 5000,
      budgetMax: 8000, // overlap
      lifestyle: 'social', // mismatch (10%)
      cleanliness: 'medium', // mismatch (10%)
      floor: 'any'
    }, 'Data Scientist', ['reading']); // mismatch goals/interests

    // 4. Hard Reject Candidate (Wrong room type, wrong gender, budget no overlap)
    hardRejectCandidateId = await createStudent('hardreject@match.com', 'Female', {
      roomType: 'single', // mismatch
      city: 'Mumbai', // mismatch
      budgetMin: 10000,
      budgetMax: 15000 // mismatch
    }, 'Doctor', []);

    // 5. Incomplete Student (No preference/profile)
    incompleteStudentId = await createStudent('incomplete@match.com', null, null, null, []);
    incompleteStudentToken = generateToken(incompleteStudentId);
  });

  afterAll(async () => {
    await prisma.matchRequest.deleteMany({});
    await prisma.match.deleteMany({});
    await prisma.studentInterest.deleteMany({});
    await prisma.interest.deleteMany({});
    await prisma.studentPreference.deleteMany({});
    await prisma.studentProfile.deleteMany({});
    await prisma.user.deleteMany({ where: { role: 'STUDENT' } });
    await prisma.$disconnect();
  });

  it('should handle incomplete profile/preference correctly', async () => {
    const res = await request(app)
      .get('/api/matches/recommendations')
      .set('Authorization', `Bearer ${incompleteStudentToken}`);
    
    expect(res.statusCode).toEqual(400);
    expect(res.body.message).toContain('Incomplete profile or preferences');
  });

  it('should calculate exact match perfectly (100% score)', async () => {
    const res = await request(app)
      .post('/api/matches/calculate')
      .set('Authorization', `Bearer ${mainStudentToken}`)
      .send({ candidateId: perfectCandidateId });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.compatibilityScore).toBe(100);
    expect(res.body.data.matchedReasons.length).toBeGreaterThan(5);
  });

  it('should calculate partial match correctly', async () => {
    const res = await request(app)
      .post('/api/matches/calculate')
      .set('Authorization', `Bearer ${mainStudentToken}`)
      .send({ candidateId: partialCandidateId });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.compatibilityScore).toBeLessThan(100);
    expect(res.body.data.compatibilityScore).toBeGreaterThan(0);
    expect(res.body.data.mismatchReasons).toContain('Different sleep preferences (early-sleeper vs night-owl)');
    expect(res.body.data.breakdown.foodPreference).toBe(0);
  });

  it('should reject hard filter mismatches (Score 0)', async () => {
    const res = await request(app)
      .post('/api/matches/calculate')
      .set('Authorization', `Bearer ${mainStudentToken}`)
      .send({ candidateId: hardRejectCandidateId });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.compatibilityScore).toBe(0);
    expect(res.body.data.mismatchReasons[0]).toContain('hard filters');
  });

  it('should prevent self-matching', async () => {
    const res = await request(app)
      .post('/api/matches/calculate')
      .set('Authorization', `Bearer ${mainStudentToken}`)
      .send({ candidateId: mainStudentId });
    
    expect(res.statusCode).toEqual(400);
    expect(res.body.message).toContain('Cannot match with yourself');
  });

  it('should get recommendations sorted by compatibility with pagination', async () => {
    const res = await request(app)
      .get('/api/matches/recommendations?page=1&limit=2')
      .set('Authorization', `Bearer ${mainStudentToken}`);
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.length).toBe(2);
    // Perfect match should be first
    expect(res.body.data[0].studentId).toBe(perfectCandidateId);
    expect(res.body.data[0].compatibilityScore).toBe(100);
    // Partial match should be second
    expect(res.body.data[1].studentId).toBe(partialCandidateId);
    expect(res.body.data[1].compatibilityScore).toBeLessThan(100);
    
    // Hard reject should be filtered out
    const hardRejectIncluded = res.body.data.find(d => d.studentId === hardRejectCandidateId);
    expect(hardRejectIncluded).toBeUndefined();
  });
});
