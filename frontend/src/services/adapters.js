/**
 * Adapters convert backend (Prisma/Express) responses into the shapes the
 * RoomWe UI components were designed around, and back again for saving.
 */

const FILE_BASE = import.meta.env.VITE_FILE_URL || '';

// ── small helpers ────────────────────────────────────────────────────────────
export const cap = (s = '') =>
  String(s).split(/\s+/).map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');

const initials = (name = '?') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || '?';

/** Inline SVG avatar so we never render a broken <img> and never need the network. */
export function avatarDataUri(name = '?') {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#7C3AED"/><stop offset="1" stop-color="#A78BFA"/></linearGradient></defs>` +
    `<rect width="200" height="200" fill="url(#g)"/>` +
    `<text x="100" y="116" font-family="Arial,Helvetica,sans-serif" font-size="72" font-weight="700" ` +
    `fill="#fff" text-anchor="middle">${initials(name).replace(/[<>&]/g, '')}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function photoUrl(photo, name) {
  if (!photo) return avatarDataUri(name);
  if (/^(https?:|data:)/i.test(photo)) return photo;
  return `${FILE_BASE}${photo}`;
}

export function timeAgo(date) {
  const d = new Date(date);
  const sec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (sec < 60) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr > 1 ? 's' : ''} ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} day${day > 1 ? 's' : ''} ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const fmtTime = (date) =>
  new Date(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

export function dayLabel(date) {
  const d = new Date(date);
  const today = new Date();
  const yest = new Date(); yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yest.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

// ── vocabulary maps (backend value <-> UI label) ─────────────────────────────
const maps = {
  sleep:       { 'early-sleeper': 'Early Bird', 'night-owl': 'Night Owl', flexible: 'Flexible' },
  food:        { vegetarian: 'Vegetarian', 'non-vegetarian': 'Non-Vegetarian', eggetarian: 'Eggetarian', 'no-preference': 'No Preference' },
  lifestyle:   { quiet: 'Introvert', balanced: 'Ambivert', social: 'Extrovert' },
  cleanliness: { high: 'Very Clean', medium: 'Clean', flexible: 'Moderate' },
  roomType:    { single: 'Single', double: 'Double Sharing', triple: 'Triple Sharing' },
};
const invert = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
const inverse = Object.fromEntries(Object.entries(maps).map(([k, v]) => [k, invert(v)]));
const show = (field, v) => (v ? maps[field][String(v).toLowerCase()] || cap(v) : '');
const store = (field, v) => (v ? inverse[field][v] || String(v).toLowerCase() : undefined);

function buildTags(pr = {}) {
  const tags = [];
  if (pr.sleep === 'night-owl') tags.push('Night Owl');
  if (pr.sleep === 'early-sleeper') tags.push('Early Bird');
  if (pr.cleanliness === 'high') tags.push('Very Clean');
  else if (pr.cleanliness === 'medium') tags.push('Clean');
  if (pr.lifestyle === 'social') tags.push('Social');
  if (pr.lifestyle === 'quiet') tags.push('Quiet');
  if (pr.noise === 'low' && !tags.includes('Quiet')) tags.push('Quiet');
  return tags;
}

const interestNames = (list = []) =>
  list.map((si) => cap(si?.interest?.name || '')).filter(Boolean);

// ── roommates ────────────────────────────────────────────────────────────────
/** recommendation record from GET /matches/recommendations -> UI roommate */
export function toRoommate(rec) {
  const c = rec.candidate || {};
  const pr = c.preferences || {};
  return {
    id: rec.studentId,
    name: c.name || 'Student',
    photo: photoUrl(c.photo, c.name),
    college: c.college || 'College not specified',
    course: c.course || c.branch || '',
    year: c.year || '',
    bio: c.goals || 'No bio added yet.',
    compatibility: Math.round(rec.compatibilityScore || 0),
    budget: { min: pr.budgetMin || 0, max: pr.budgetMax || 0 },
    location: [pr.area, pr.city || c.city].filter(Boolean).join(', ') || 'Not specified',
    tags: buildTags(pr),
    interests: interestNames(c.studentInterests),
    gender: c.gender || '',
    roomType: show('roomType', pr.roomType),
    sleepSchedule: show('sleep', pr.sleep),
    foodPref: show('food', pr.food),
    cleanliness: show('cleanliness', pr.cleanliness),
    socialLevel: show('lifestyle', pr.lifestyle),
    verified: true,
    lastActive: 'Recently',
    hardFilterPassed: rec.hardFilterPassed !== false,
    profileIncomplete: Boolean(rec.profileIncomplete),
    isMlScored: Boolean(rec.isMlScored),
    breakdown: rec.breakdown || {},
    matchedReasons: rec.matchedReasons || [],
    mismatchReasons: rec.mismatchReasons || [],
  };
}

/** public student object used inside match requests / mutual matches */
export function toPerson(p = {}) {
  return {
    id: p.id,
    name: p.name || 'Student',
    photo: photoUrl(p.photo, p.name),
    college: p.college || '',
    course: p.course || p.branch || '',
    year: p.year || '',
    city: p.city || '',
    gender: p.gender || '',
    bio: p.goals || '',
    email: p.email,
  };
}

// ── own profile ──────────────────────────────────────────────────────────────
export function toProfile(student = {}, prefs = null, user = {}) {
  const pr = prefs || {};
  return {
    id: user.id,
    name: student.name || '',
    email: user.email || '',
    photo: photoUrl(student.photo, student.name || user.email),
    rawPhoto: student.photo || null,
    college: student.college || '',
    course: student.course || '',
    year: student.year || '',
    age: student.age || '',
    gender: student.gender || '',
    city: student.city || pr.city || '',
    bio: student.goals || '',
    budget: { min: pr.budgetMin ?? '', max: pr.budgetMax ?? '' },
    area: pr.area || '',
    floor: pr.floor || '',
    location: student.city || pr.city || '',
    tags: buildTags(pr),
    interests: (student.interests || []).map(cap),
    roomType: show('roomType', pr.roomType),
    sleepSchedule: show('sleep', pr.sleep),
    foodPref: show('food', pr.food),
    cleanliness: show('cleanliness', pr.cleanliness),
    socialLevel: show('lifestyle', pr.lifestyle),
    verified: true,
    profileCompletion: student.completionPercentage ?? 0,
    joinedDate: user.createdAt
      ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
      : '',
  };
}

/** UI draft -> { profile, prefs } payloads for the backend */
export function fromProfile(d) {
  const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v));
  const profile = {
    name: d.name?.trim() || undefined,
    college: d.college ?? undefined,
    course: d.course ?? undefined,
    year: d.year ?? undefined,
    city: d.city ?? undefined,
    goals: d.bio ?? undefined,
    age: num(d.age),
    gender: d.gender || undefined,
    interests: (d.interests || []).map((i) => i.toLowerCase()),
  };
  const prefs = {
    roomType: store('roomType', d.roomType),
    sleep: store('sleep', d.sleepSchedule),
    food: store('food', d.foodPref),
    lifestyle: store('lifestyle', d.socialLevel),
    cleanliness: store('cleanliness', d.cleanliness),
    budgetMin: num(d.budget?.min),
    budgetMax: num(d.budget?.max),
    city: d.city || undefined,
    area: d.area?.trim() || undefined,
    floor: d.floor || undefined,
  };
  return { profile, prefs };
}

// ── hostels ──────────────────────────────────────────────────────────────────
const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&h=500&fit=crop',
  'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&h=500&fit=crop',
  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=500&fit=crop',
  'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=800&h=500&fit=crop',
];

const FACILITIES = ['WiFi','Meals','AC','Gym','Laundry','Security','CCTV','Housekeeping','Power Backup','Study Room',
  'Parking','Attached Bathroom','Geyser','TV','Refrigerator','Common Room','RO Water','Lift'];
const FACILITY_KEY = Object.fromEntries(FACILITIES.map((f) => [f.toLowerCase().replace(/[^a-z0-9]/g, ''), f]));
export const canonFacility = (name = '') => FACILITY_KEY[name.toLowerCase().replace(/[^a-z0-9]/g, '')] || cap(name);

const ROOM_LABEL = { single: 'Single', double: 'Double Sharing', triple: 'Triple Sharing' };

export function toHostel(h = {}) {
  const rooms = h.rooms || [];
  const rent = { single: null, double: null, triple: null };
  rooms.forEach((r) => {
    const k = String(r.roomType).toLowerCase();
    if (k in rent && (rent[k] === null || r.price < rent[k])) rent[k] = r.price;
  });
  if (!rent.single && !rent.double && !rent.triple && h.rent) rent.double = h.rent;

  const grouped = {};
  rooms.forEach((r) => {
    const k = String(r.roomType).toLowerCase();
    const g = grouped[k] || (grouped[k] = {
      type: ROOM_LABEL[k] || cap(k), rent: r.price, available: 0,
      floor: r.floor ? ordinal(r.floor) : '-', bathroom: r.bathroom ? cap(r.bathroom) : 'Common',
    });
    g.available += r.availableBeds || 0;
    if (r.price < g.rent) g.rent = r.price;
  });

  const facilities = (h.amenities || []).map((a) => (typeof a === 'string' ? a : a?.amenity?.name || '')).filter(Boolean).map(canonFacility);
  const reviews = (h.reviews || []).map((r) => ({
    user: r.user?.studentProfile?.name || 'Student',
    rating: r.rating,
    comment: r.comment || '',
    date: new Date(r.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
  }));
  const images = h.images && h.images.length ? h.images : FALLBACK_IMAGES;
  const rules = (h.rules || '').split(/\n|;/).map((s) => s.trim()).filter(Boolean);
  const location = [h.locality, h.city].filter(Boolean).join(', ') || [h.address, h.city].filter(Boolean).join(', ');
  const tags = [];
  if (h.gender === 'Female') tags.push('Girls Only');
  if (h.gender === 'Male') tags.push('Boys Only');
  if (h.foodAvailability) tags.push('Meals Included');
  if (facilities.includes('AC')) tags.push('AC');

  return {
    id: h.id,
    name: h.name,
    type: h.type || 'PG',
    gender: h.gender || 'Co-ed',
    location,
    address: h.address,
    nearestCollege: h.nearestCollege || '',
    distance: h.distance || '',
    rating: Number(Number(h.rating || 0).toFixed(1)),
    reviewCount: reviews.length,
    rent,
    minRent: Math.min(...Object.values(rent).filter(Boolean), Infinity) === Infinity ? 0 : Math.min(...Object.values(rent).filter(Boolean)),
    availableRooms: rooms.reduce((n, r) => n + (r.availableBeds || 0), 0),
    images,
    facilities,
    roomTypes: Object.values(grouped),
    messMenu: { breakfast: !!h.foodAvailability, lunch: !!h.foodAvailability, dinner: !!h.foodAvailability, type: h.foodAvailability ? 'Mess facility available' : 'No mess facility' },
    foodAvailability: !!h.foodAvailability,
    houseRules: rules,
    about: h.description || 'No description provided.',
    ownerName: h.ownerName || 'Owner',
    ownerPhone: h.ownerPhone || '',
    ownerEmail: h.owner?.email || '',
    securityDeposit: h.securityDeposit || 0,
    verified: !!h.verified,
    featured: !!h.featured,
    tags: [...new Set(tags)],
    reviews,
  };
}

// ── notifications ────────────────────────────────────────────────────────────
const NOTE_TYPE = {
  NEW_MATCH_REQUEST: 'match_request',
  MATCH_ACCEPTED: 'match_accepted',
  NEW_MESSAGE: 'message',
  HOSTEL_VISIT: 'hostel',
};
const NOTE_TITLE = {
  match_request: 'New match request',
  match_accepted: 'Match accepted 🎉',
  message: 'New message',
  hostel: 'Hostel visit',
  system: 'Notification',
};

export function toNotification(n) {
  const type = NOTE_TYPE[n.type] || 'system';
  let text = n.content;
  let conversationId = null;
  try {
    const parsed = JSON.parse(n.content);
    if (parsed && typeof parsed === 'object') {
      text = parsed.message || text;
      conversationId = parsed.conversationId || null;
    }
  } catch { /* plain text content */ }
  return {
    id: n.id,
    type,
    conversationId,
    title: NOTE_TITLE[type],
    message: text,
    avatar: null,
    time: timeAgo(n.createdAt),
    read: !!n.isRead,
    actionable: type === 'match_request',
  };
}

// ── chat ─────────────────────────────────────────────────────────────────────
export function toConversation(c) {
  const r = c.roommate || {};
  const name = r.studentProfile?.name || (r.email ? r.email.split('@')[0] : 'Student');
  return {
    id: c.id,
    matchId: c.matchId,
    participant: {
      id: r.id, name, photo: photoUrl(r.studentProfile?.photo, name), college: '', online: false,
    },
    lastMessage: c.latestMessage?.content || 'Say hi 👋',
    lastTime: c.latestMessage ? fmtTime(c.latestMessage.createdAt) : '',
    updatedAt: c.updatedAt,
    unread: c.unreadCount ?? 0,
    messages: [],
    loaded: false,
  };
}

export function toMessage(m, myId) {
  return {
    id: m.id,
    senderId: m.senderId === myId ? 'me' : m.senderId,
    text: m.content,
    time: fmtTime(m.createdAt),
    date: dayLabel(m.createdAt),
    createdAt: m.createdAt,
  };
}
