/* eslint-disable no-console */
// Seeds demo data so the app looks alive right after setup.
//   npm run seed        (from the project root)  or  npx prisma db seed  (from /backend)
//
// Demo logins (password for all: password123)
//   priya@roomwe.com    -> main student account used in the UI screenshots (Female, Delhi)
//   student@roomwe.com  -> male student account
//   owner@roomwe.com    -> hostel owner (API only)
//   admin@roomwe.com    -> admin (API only)
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const IMG = {
  a: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&h=500&fit=crop',
  b: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&h=500&fit=crop',
  c: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=500&fit=crop',
  d: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=800&h=500&fit=crop',
  e: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&h=500&fit=crop',
  f: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=500&fit=crop',
  g: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&h=500&fit=crop',
};

// ── students ────────────────────────────────────────────────────────────────
const students = [
  {
    email: 'priya@roomwe.com',
    profile: { name: 'Priya Sharma', age: 20, gender: 'Female', college: 'Delhi University', course: 'Computer Science', year: '2nd Year', city: 'Delhi', state: 'Delhi', goals: 'CS student looking for a clean and quiet roommate near North Campus. Love coding, yoga and exploring the city.' },
    pref: { food: 'vegetarian', sleep: 'night-owl', lifestyle: 'balanced', cleanliness: 'high', noise: 'low', roomType: 'double', budgetMin: 6000, budgetMax: 9000, city: 'Delhi', area: 'North Delhi' },
    interests: ['coding', 'yoga', 'movies', 'reading', 'cooking'],
  },
  {
    email: 'aditi@roomwe.com',
    profile: { name: 'Aditi Sharma', age: 20, gender: 'Female', college: 'Delhi University', course: 'Computer Science', year: '2nd Year', city: 'Delhi', state: 'Delhi', goals: 'CS enthusiast who loves coding late nights and morning yoga. Looking for a calm, studious roommate.' },
    pref: { food: 'vegetarian', sleep: 'night-owl', lifestyle: 'balanced', cleanliness: 'high', noise: 'low', roomType: 'double', budgetMin: 6000, budgetMax: 9000, city: 'Delhi', area: 'North Delhi' },
    interests: ['coding', 'yoga', 'movies', 'reading'],
  },
  {
    email: 'sneha@roomwe.com',
    profile: { name: 'Sneha Patel', age: 19, gender: 'Female', college: 'Miranda House', course: 'Economics Honours', year: '2nd Year', city: 'Delhi', state: 'Delhi', goals: 'Quiet bookworm who prefers peace and structure. Looking for a like-minded studious roommate.' },
    pref: { food: 'vegetarian', sleep: 'early-sleeper', lifestyle: 'quiet', cleanliness: 'high', noise: 'low', roomType: 'double', budgetMin: 5000, budgetMax: 8000, city: 'Delhi', area: 'North Delhi' },
    interests: ['reading', 'chess', 'art', 'music'],
  },
  {
    email: 'kavya@roomwe.com',
    profile: { name: 'Kavya Nair', age: 21, gender: 'Female', college: 'Jamia Millia Islamia', course: 'Mass Communication', year: '3rd Year', city: 'Delhi', state: 'Delhi', goals: 'Creative soul into photography and travel. Want a friendly, social roommate.' },
    pref: { food: 'non-vegetarian', sleep: 'night-owl', lifestyle: 'social', cleanliness: 'medium', noise: 'medium', roomType: 'double', budgetMin: 7000, budgetMax: 11000, city: 'Delhi', area: 'South Delhi' },
    interests: ['photography', 'travel', 'music', 'dance'],
  },
  {
    email: 'ritika@roomwe.com',
    profile: { name: 'Ritika Gupta', age: 20, gender: 'Female', college: 'IP University', course: 'Business Studies', year: '2nd Year', city: 'Delhi', state: 'Delhi', goals: 'Aspiring entrepreneur. Early riser, gym regular, tidy and organised.' },
    pref: { food: 'vegetarian', sleep: 'early-sleeper', lifestyle: 'balanced', cleanliness: 'high', noise: 'low', roomType: 'double', budgetMin: 6500, budgetMax: 10000, city: 'Delhi', area: 'West Delhi' },
    interests: ['gym', 'cooking', 'travel', 'reading'],
  },
  {
    email: 'student@roomwe.com',
    profile: { name: 'Arjun Verma', age: 21, gender: 'Male', college: 'Delhi University', course: 'Commerce', year: '3rd Year', city: 'Delhi', state: 'Delhi', goals: 'Commerce student who loves cricket and gaming. Easy-going roommate.' },
    pref: { food: 'non-vegetarian', sleep: 'night-owl', lifestyle: 'social', cleanliness: 'medium', noise: 'medium', roomType: 'double', budgetMin: 5000, budgetMax: 9000, city: 'Delhi', area: 'North Delhi' },
    interests: ['cricket', 'gaming', 'music', 'movies'],
  },
  {
    email: 'rohan@roomwe.com',
    profile: { name: 'Rohan Mehta', age: 21, gender: 'Male', college: 'IIT Delhi', course: 'Mechanical Engineering', year: '3rd Year', city: 'Delhi', state: 'Delhi', goals: 'Gym enthusiast and early riser. Love cooking on weekends.' },
    pref: { food: 'non-vegetarian', sleep: 'early-sleeper', lifestyle: 'social', cleanliness: 'medium', noise: 'medium', roomType: 'double', budgetMin: 7000, budgetMax: 12000, city: 'Delhi', area: 'South Delhi' },
    interests: ['gym', 'cooking', 'cricket', 'trekking'],
  },
  {
    email: 'karan@roomwe.com',
    profile: { name: 'Karan Singh', age: 22, gender: 'Male', college: 'DTU', course: 'Software Engineering', year: '4th Year', city: 'Delhi', state: 'Delhi', goals: 'Placement-season grinder. Need a quiet room to code.' },
    pref: { food: 'vegetarian', sleep: 'night-owl', lifestyle: 'quiet', cleanliness: 'high', noise: 'low', roomType: 'double', budgetMin: 6000, budgetMax: 9500, city: 'Delhi', area: 'West Delhi' },
    interests: ['coding', 'gaming', 'movies'],
  },
];

// ── hostels ─────────────────────────────────────────────────────────────────
const hostels = [
  {
    name: 'Sunrise Girls PG', type: 'PG', gender: 'Female', locality: 'Kamla Nagar', city: 'Delhi', state: 'Delhi',
    address: '12, Kamla Nagar, North Delhi', nearestCollege: 'Delhi University North Campus', distance: '1.3 km',
    rating: 4.8, verified: true, featured: true, foodAvailability: true, securityDeposit: 8000,
    description: 'A safe and comfortable PG for girls near the University. Clean rooms, nutritious meals, and a friendly environment.',
    rules: 'No smoking\nNo alcohol\nGuests allowed till 9 PM\nNo loud music after 10 PM',
    ownerName: 'Mrs. Sunita Arora', ownerPhone: '+91 98765 43210', images: [IMG.a, IMG.b, IMG.c, IMG.d],
    amenities: ['wifi', 'meals', 'laundry', 'security', 'cctv', 'ac', 'housekeeping', 'power backup'],
    rooms: [
      { roomNumber: '201', roomType: 'single', price: 10000, floor: 2, totalBeds: 1, availableBeds: 1, bathroom: 'attached' },
      { roomNumber: '301', roomType: 'double', price: 8000, floor: 3, totalBeds: 2, availableBeds: 2, bathroom: 'common' },
      { roomNumber: '101', roomType: 'triple', price: 6500, floor: 1, totalBeds: 3, availableBeds: 0, bathroom: 'common' },
    ],
  },
  {
    name: 'Green Valley Hostel', type: 'Hostel', gender: 'Male', locality: 'Rohini Sector 11', city: 'Delhi', state: 'Delhi',
    address: 'Sector 11, Rohini, West Delhi', nearestCollege: 'DTU (Delhi Technical University)', distance: '2.1 km',
    rating: 4.3, verified: true, featured: true, foodAvailability: true, securityDeposit: 6000,
    description: 'Affordable boys hostel with a gym, study room and 24x7 power backup, close to DTU.',
    rules: 'No smoking\nEntry closes at 11 PM\nVisitors in common area only',
    ownerName: 'Mr. Rajesh Kumar', ownerPhone: '+91 98111 22334', images: [IMG.e, IMG.f, IMG.g],
    amenities: ['wifi', 'meals', 'laundry', 'gym', 'study room', 'power backup', 'cctv'],
    rooms: [
      { roomNumber: '110', roomType: 'double', price: 6500, floor: 1, totalBeds: 2, availableBeds: 2, bathroom: 'common' },
      { roomNumber: '210', roomType: 'triple', price: 5000, floor: 2, totalBeds: 3, availableBeds: 3, bathroom: 'common' },
    ],
  },
  {
    name: 'Urban Nest Co-living', type: 'PG', gender: 'Co-ed', locality: 'Hauz Khas', city: 'Delhi', state: 'Delhi',
    address: '45, Hauz Khas Village, South Delhi', nearestCollege: 'IIT Delhi', distance: '1.8 km',
    rating: 4.6, verified: true, featured: true, foodAvailability: false, securityDeposit: 12000,
    description: 'Modern co-living with fully furnished AC rooms, fast WiFi and a rooftop lounge.',
    rules: 'No smoking inside rooms\nQuiet hours 11 PM - 6 AM\nGuests need prior approval',
    ownerName: 'Ms. Neha Kapoor', ownerPhone: '+91 99999 88776', images: [IMG.b, IMG.d, IMG.a],
    amenities: ['wifi', 'ac', 'laundry', 'security', 'cctv', 'housekeeping', 'parking', 'power backup'],
    rooms: [
      { roomNumber: 'A1', roomType: 'single', price: 14000, floor: 1, totalBeds: 1, availableBeds: 1, bathroom: 'attached' },
      { roomNumber: 'B2', roomType: 'double', price: 9500, floor: 2, totalBeds: 2, availableBeds: 1, bathroom: 'attached' },
    ],
  },
  {
    name: 'Scholars Den Boys PG', type: 'PG', gender: 'Male', locality: 'Mukherjee Nagar', city: 'Delhi', state: 'Delhi',
    address: 'Gali 5, Mukherjee Nagar, North Delhi', nearestCollege: 'Delhi University North Campus', distance: '2.5 km',
    rating: 4.1, verified: false, featured: false, foodAvailability: true, securityDeposit: 5000,
    description: 'Budget-friendly PG for students and competitive exam aspirants with a quiet study environment.',
    rules: 'No loud music\nNo smoking\nGate closes at 10:30 PM',
    ownerName: 'Mr. Vinod Sharma', ownerPhone: '+91 98200 11223', images: [IMG.c, IMG.e, IMG.f],
    amenities: ['wifi', 'meals', 'study room', 'power backup'],
    rooms: [
      { roomNumber: '12', roomType: 'double', price: 5500, floor: 1, totalBeds: 2, availableBeds: 2, bathroom: 'common' },
      { roomNumber: '14', roomType: 'triple', price: 4500, floor: 2, totalBeds: 3, availableBeds: 2, bathroom: 'common' },
    ],
  },
  {
    name: 'Lotus Ladies Hostel', type: 'Hostel', gender: 'Female', locality: 'Pitampura', city: 'Delhi', state: 'Delhi',
    address: 'Block C, Pitampura, North West Delhi', nearestCollege: 'IP University', distance: '3.0 km',
    rating: 4.5, verified: true, featured: false, foodAvailability: true, securityDeposit: 7000,
    description: 'Secure ladies hostel with a female warden, CCTV, biometric entry and homely food.',
    rules: 'No smoking\nNo alcohol\nGuests until 8 PM\nIn-time 9:30 PM',
    ownerName: 'Mrs. Anita Jain', ownerPhone: '+91 98100 55667', images: [IMG.d, IMG.a, IMG.b],
    amenities: ['wifi', 'meals', 'laundry', 'security', 'cctv', 'geyser', 'power backup'],
    rooms: [
      { roomNumber: '21', roomType: 'double', price: 7000, floor: 2, totalBeds: 2, availableBeds: 1, bathroom: 'attached' },
      { roomNumber: '22', roomType: 'triple', price: 5500, floor: 2, totalBeds: 3, availableBeds: 2, bathroom: 'common' },
    ],
  },
  {
    name: 'Metro View Stay', type: 'PG', gender: 'Co-ed', locality: 'Laxmi Nagar', city: 'Delhi', state: 'Delhi',
    address: 'Near Laxmi Nagar Metro, East Delhi', nearestCollege: 'GGSIPU East Campus', distance: '1.0 km',
    rating: 3.9, verified: false, featured: false, foodAvailability: false, securityDeposit: 4000,
    description: 'Right next to the metro station. Simple rooms, good connectivity, budget friendly.',
    rules: 'No smoking\nRespect quiet hours',
    ownerName: 'Mr. Suresh Gupta', ownerPhone: '+91 97110 33445', images: [IMG.f, IMG.g, IMG.e],
    amenities: ['wifi', 'ac', 'laundry'],
    rooms: [
      { roomNumber: '5', roomType: 'single', price: 8000, floor: 3, totalBeds: 1, availableBeds: 1, bathroom: 'attached' },
      { roomNumber: '6', roomType: 'double', price: 6000, floor: 3, totalBeds: 2, availableBeds: 2, bathroom: 'common' },
    ],
  },
];

async function main() {
  console.log('Seeding database...');

  // Clear in dependency order so re-running the seed never hits FK errors
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.match.deleteMany();
  await prisma.matchRequest.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.review.deleteMany();
  await prisma.analyticsEvent.deleteMany();
  await prisma.studentInterest.deleteMany();
  await prisma.interest.deleteMany();
  await prisma.hostelAmenity.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.room.deleteMany();
  await prisma.hostel.deleteMany();
  await prisma.studentPreference.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash('password123', 10);

  await prisma.user.create({ data: { email: 'admin@roomwe.com', password, role: 'ADMIN' } });
  const owner = await prisma.user.create({ data: { email: 'owner@roomwe.com', password, role: 'HOSTEL_OWNER' } });

  // Interests
  const interestNames = [...new Set(students.flatMap((s) => s.interests))];
  const interestRecs = {};
  for (const name of interestNames) {
    interestRecs[name] = await prisma.interest.create({ data: { name } });
  }

  // Students
  const created = {};
  for (const s of students) {
    const user = await prisma.user.create({
      data: {
        email: s.email,
        password,
        role: 'STUDENT',
        studentProfile: {
          create: {
            ...s.profile,
            studentInterests: { create: s.interests.map((n) => ({ interestId: interestRecs[n].id })) },
          },
        },
        studentPreference: { create: s.pref },
      },
    });
    created[s.email] = user;
  }

  // Amenities + hostels
  const amenityNames = [...new Set(hostels.flatMap((h) => h.amenities))];
  const amenityRecs = {};
  for (const name of amenityNames) {
    amenityRecs[name] = await prisma.amenity.create({ data: { name } });
  }

  const createdHostels = [];
  for (const h of hostels) {
    const { amenities, rooms, ...data } = h;
    const hostel = await prisma.hostel.create({
      data: {
        ...data,
        ownerId: owner.id,
        amenities: { create: amenities.map((n) => ({ amenityId: amenityRecs[n].id })) },
        rooms: { create: rooms },
      },
    });
    createdHostels.push(hostel);
  }

  // A few reviews (from seeded students)
  const reviewers = [created['priya@roomwe.com'], created['aditi@roomwe.com'], created['sneha@roomwe.com']];
  const comments = [
    [5, 'Excellent food and very safe. Highly recommend!'],
    [5, 'Great atmosphere for studying. Warden is very helpful.'],
    [4, 'Good location and facilities. WiFi could be faster.'],
  ];
  for (const hostel of createdHostels.slice(0, 3)) {
    for (let i = 0; i < reviewers.length; i += 1) {
      await prisma.review.create({
        data: { userId: reviewers[i].id, hostelId: hostel.id, rating: comments[i][0], comment: comments[i][1] },
      });
    }
  }

  // A pending incoming match request for Priya so the Matches page isn't empty
  await prisma.matchRequest.create({
    data: { senderId: created['aditi@roomwe.com'].id, receiverId: created['priya@roomwe.com'].id, status: 'PENDING' },
  });
  await prisma.notification.create({
    data: { userId: created['priya@roomwe.com'].id, type: 'NEW_MATCH_REQUEST', content: 'You have a new match request from Aditi Sharma!' },
  });

  console.log(`Seeded ${students.length} students, ${createdHostels.length} hostels.`);
  console.log('Login with priya@roomwe.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
