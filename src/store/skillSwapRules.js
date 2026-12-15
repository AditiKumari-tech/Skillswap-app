export const ROLL_NUMBER = '2603001052';
export const STORAGE_KEY = 'skillswap_store_v1';
export const STORE_VERSION = 3;
export const STARTING_CREDITS = 10;

export const MAX_ACTIVE_BOOKINGS = 3;
export const FREE_CANCELLATION_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
export const MIN_CREDIT_COST = 1;
export const MAX_CREDIT_COST = 5;
export const ALLOWED_DURATIONS_MIN = [30, 60];
export const BOOKING_HORIZON_DAYS = 7;

export const SKILL_CATEGORIES = [
  'Engineering',
  'Data & AI',
  'Design',
  'System Design',
  'Career & Prep',
];

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const BOOKING_STATUS = {
  BOOKED: 'Booked',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const DEMO_MEMBERS = [
  {
    id: 'aarav',
    name: 'Aarav Sharma',
    headline: 'Frontend & React Architecture',
    initials: 'AS',
    accent: '#4f46e5',
    skills: ['React', 'TypeScript', 'UI Systems'],
  },
  {
    id: 'priya',
    name: 'Priya Verma',
    headline: 'Data Science & Python ML',
    initials: 'PV',
    accent: '#059669',
    skills: ['Python', 'Pandas', 'SQL'],
  },
  {
    id: 'rohan',
    name: 'Rohan Gupta',
    headline: 'Product Design & Prototyping',
    initials: 'RG',
    accent: '#d97706',
    skills: ['Figma', 'UX Research', 'Design Tokens'],
  },
  {
    id: 'ananya',
    name: 'Ananya Nair',
    headline: 'Backend APIs & System Design',
    initials: 'AN',
    accent: '#db2777',
    skills: ['Node.js', 'PostgreSQL', 'API Design'],
  },
];

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function makeId(prefix, now = Date.now()) {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${String(now).slice(-5)}-${rand}`;
}

function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function getOfferById(state, offerId) {
  return state.offers.find((o) => o.id === offerId) || null;
}

function getSlotById(state, slotId) {
  return state.slots.find((s) => s.id === slotId) || null;
}

function getMemberById(state, memberId) {
  return state.members.find((m) => m.id === memberId) || null;
}

function getBookingById(state, bookingId) {
  return state.bookings.find((b) => b.id === bookingId) || null;
}

export function getOfferAverageRating(offer) {
  if (!offer || !offer.ratingCount || offer.ratingCount <= 0) {
    return 0;
  }
  return Number((offer.ratingSum / offer.ratingCount).toFixed(2));
}

export function isSlotExpired(slot, now = Date.now()) {
  return slot.status === 'open' && slot.startTime <= now;
}

export function getEffectiveSlotStatus(slot, now = Date.now()) {
  if (isSlotExpired(slot, now)) {
    return 'expired';
  }
  return slot.status;
}

export function getOfferSlots(state, offerId) {
  return state.slots
    .filter((s) => s.offerId === offerId)
    .slice()
    .sort((a, b) => a.startTime - b.startTime);
}

export function getOfferOpenSlots(state, offerId, now = Date.now()) {
  return state.slots
    .filter((s) => s.offerId === offerId && s.status === 'open' && s.startTime > now)
    .slice()
    .sort((a, b) => a.startTime - b.startTime);
}

/**
 * Generates fresh seed data anchored to real current time `now`:
 * - 12 skill offers (3 per mentor) with 30/60 min durations and 1-5 credit costs
 * - Open slots distributed over the next 7 days (1 learner per slot)
 * - 2 offers intentionally have 0 open slots so "Fully Booked" is visible immediately
 * - Initial balances strictly satisfy 10 + sum(ledger):
 *   Aarav: 6 cr, Priya: 11 cr, Rohan: 9 cr, Ananya: 8 cr
 */
export function createSeedState(now = Date.now()) {
  const offers = [
    // Aarav (3 offers)
    {
      id: 'offer_aarav_1',
      mentorId: 'aarav',
      title: 'React State & Custom Hooks Workshop',
      category: 'Engineering',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 2,
      description: 'Refactoring complex component state into composable hooks and reducers.',
      ratingSum: 14.7,
      ratingCount: 3,
      createdAt: now - 5 * DAY,
    },
    {
      id: 'offer_aarav_2',
      mentorId: 'aarav',
      title: 'CSS Grid & Accessible Modals',
      category: 'Engineering',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      description: 'Building keyboard-accessible dialogs, focus traps, and fluid responsive layouts.',
      ratingSum: 9.6,
      ratingCount: 2,
      createdAt: now - 4 * DAY,
    },
    {
      id: 'offer_aarav_3',
      mentorId: 'aarav',
      title: 'TypeScript Generics & Type Narrowing',
      category: 'Engineering',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 4,
      description: 'Designing type-safe APIs with discriminated unions, conditional types, and inference.',
      ratingSum: 15.0,
      ratingCount: 3,
      createdAt: now - 3 * DAY,
    },

    // Priya (3 offers)
    {
      id: 'offer_priya_1',
      mentorId: 'priya',
      title: 'Python Data Wrangling & Vectorization',
      category: 'Data & AI',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 2,
      description: 'Hands-on session cleaning messy CSV datasets with Pandas and NumPy.',
      ratingSum: 14.5,
      ratingCount: 3,
      createdAt: now - 5 * DAY,
    },
    {
      id: 'offer_priya_2',
      mentorId: 'priya',
      title: 'Exploratory Data Analysis in Pandas',
      category: 'Data & AI',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 2,
      description: 'Structuring reproducible notebooks and spotting data quality outliers quickly.',
      ratingSum: 9.4,
      ratingCount: 2,
      createdAt: now - 4 * DAY,
    },
    {
      id: 'offer_priya_3',
      mentorId: 'priya',
      title: 'SQL Window Functions Deep Dive',
      category: 'Data & AI',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      description: 'Mastering ROW_NUMBER, RANK, LAG/LEAD, and rolling cohort aggregates.',
      ratingSum: 19.2,
      ratingCount: 4,
      createdAt: now - 3 * DAY,
    },

    // Rohan (3 offers)
    {
      id: 'offer_rohan_1',
      mentorId: 'rohan',
      title: 'Figma Auto-Layout & Component Audit',
      category: 'Design',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      description: 'Reviewing component variants, spacing tokens, and responsive frames.',
      ratingSum: 9.2,
      ratingCount: 2,
      createdAt: now - 5 * DAY,
    },
    {
      id: 'offer_rohan_2',
      mentorId: 'rohan',
      title: 'UX Portfolio & Case Study Critique',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 2,
      description: 'Tightening storytelling, problem framing, and visual hierarchy for reviews.',
      ratingSum: 14.1,
      ratingCount: 3,
      createdAt: now - 4 * DAY,
    },
    {
      id: 'offer_rohan_3',
      mentorId: 'rohan',
      title: 'Design Tokens from Figma to Code',
      category: 'Design',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 2,
      description: 'Naming semantic color and spacing tokens that scale across products.',
      ratingSum: 9.5,
      ratingCount: 2,
      createdAt: now - 2 * DAY,
    },

    // Ananya (3 offers)
    {
      id: 'offer_ananya_1',
      mentorId: 'ananya',
      title: 'PostgreSQL Indexing & Query Plans',
      category: 'System Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 2,
      description: 'Reading EXPLAIN ANALYZE output and designing composite B-tree indexes.',
      ratingSum: 15.0,
      ratingCount: 3,
      createdAt: now - 5 * DAY,
    },
    {
      id: 'offer_ananya_2',
      mentorId: 'ananya',
      title: 'REST vs GraphQL API Tradeoffs',
      category: 'System Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 4,
      description: 'Schema versioning, pagination patterns, and HTTP caching boundaries.',
      ratingSum: 19.6,
      ratingCount: 4,
      createdAt: now - 4 * DAY,
    },
    {
      id: 'offer_ananya_3',
      mentorId: 'ananya',
      title: 'Mock Backend System Design Interview',
      category: 'Career & Prep',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      description: '60-minute live architecture walkthrough with structured rubric feedback.',
      ratingSum: 10.0,
      ratingCount: 2,
      createdAt: now - 2 * DAY,
    },
  ];

  const slots = [
    // Offer: offer_aarav_1 (1 active in-progress slot + 1 open slot on Day 2)
    {
      id: 'slot_seed_active_1',
      offerId: 'offer_aarav_1',
      mentorId: 'aarav',
      startTime: now - 20 * MINUTE,
      endTime: now + 40 * MINUTE,
      durationMinutes: 60,
      status: 'booked',
      bookingId: 'BK-1003',
      createdAt: now - 2 * DAY,
    },
    {
      id: 'slot_seed_aarav_1_open',
      offerId: 'offer_aarav_1',
      mentorId: 'aarav',
      startTime: now + 2 * DAY + 3 * HOUR,
      endTime: now + 2 * DAY + 4 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_aarav_2 (2 open slots over next 7 days)
    {
      id: 'slot_seed_open_3',
      offerId: 'offer_aarav_2',
      mentorId: 'aarav',
      startTime: now + 4 * HOUR,
      endTime: now + 4 * HOUR + 30 * MINUTE,
      durationMinutes: 30,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },
    {
      id: 'slot_seed_aarav_2_open2',
      offerId: 'offer_aarav_2',
      mentorId: 'aarav',
      startTime: now + 4 * DAY + 2 * HOUR,
      endTime: now + 4 * DAY + 2 * HOUR + 30 * MINUTE,
      durationMinutes: 30,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_aarav_3 (1 open slot on Day 5)
    {
      id: 'slot_seed_aarav_3_open',
      offerId: 'offer_aarav_3',
      mentorId: 'aarav',
      startTime: now + 5 * DAY + 1 * HOUR,
      endTime: now + 5 * DAY + 2 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_priya_1 (1 past completed + 1 open slot on Day 3)
    {
      id: 'slot_seed_past_1',
      offerId: 'offer_priya_1',
      mentorId: 'priya',
      startTime: now - 1 * DAY - 2 * HOUR,
      endTime: now - 1 * DAY - 1 * HOUR,
      durationMinutes: 60,
      status: 'completed',
      bookingId: 'BK-1001',
      createdAt: now - 3 * DAY,
    },
    {
      id: 'slot_seed_priya_1_open',
      offerId: 'offer_priya_1',
      mentorId: 'priya',
      startTime: now + 3 * DAY + 4 * HOUR,
      endTime: now + 3 * DAY + 5 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_priya_2 (ONLY 1 booked slot => 0 open slots => "Fully Booked"!)
    {
      id: 'slot_seed_booked_free',
      offerId: 'offer_priya_2',
      mentorId: 'priya',
      startTime: now + 5 * HOUR,
      endTime: now + 6 * HOUR,
      durationMinutes: 60,
      status: 'booked',
      bookingId: 'BK-1005',
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_priya_3 (2 open slots over next 7 days)
    {
      id: 'slot_seed_open_4',
      offerId: 'offer_priya_3',
      mentorId: 'priya',
      startTime: now + 1 * DAY + 2 * HOUR,
      endTime: now + 1 * DAY + 3 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },
    {
      id: 'slot_seed_priya_3_open2',
      offerId: 'offer_priya_3',
      mentorId: 'priya',
      startTime: now + 6 * DAY + 2 * HOUR,
      endTime: now + 6 * DAY + 3 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_rohan_1 (1 past completed + 1 open slot on Day 2)
    {
      id: 'slot_seed_past_2',
      offerId: 'offer_rohan_1',
      mentorId: 'rohan',
      startTime: now - 2 * DAY - 3 * HOUR,
      endTime: now - 2 * DAY - 2 * HOUR - 30 * MINUTE,
      durationMinutes: 30,
      status: 'completed',
      bookingId: 'BK-1002',
      createdAt: now - 4 * DAY,
    },
    {
      id: 'slot_seed_rohan_1_open',
      offerId: 'offer_rohan_1',
      mentorId: 'rohan',
      startTime: now + 2 * DAY + 1 * HOUR,
      endTime: now + 2 * DAY + 1 * HOUR + 30 * MINUTE,
      durationMinutes: 30,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_rohan_2 (2 open slots)
    {
      id: 'slot_seed_open_1',
      offerId: 'offer_rohan_2',
      mentorId: 'rohan',
      startTime: now + 90 * MINUTE,
      endTime: now + 120 * MINUTE,
      durationMinutes: 30,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },
    {
      id: 'slot_seed_rohan_2_open2',
      offerId: 'offer_rohan_2',
      mentorId: 'rohan',
      startTime: now + 3 * DAY + 1 * HOUR,
      endTime: now + 3 * DAY + 1 * HOUR + 30 * MINUTE,
      durationMinutes: 30,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_rohan_3 (1 open slot on Day 1)
    {
      id: 'slot_seed_open_5',
      offerId: 'offer_rohan_3',
      mentorId: 'rohan',
      startTime: now + 1 * DAY + 5 * HOUR,
      endTime: now + 1 * DAY + 6 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_ananya_1 (ONLY 1 booked slot => 0 open slots => "Fully Booked"!)
    {
      id: 'slot_seed_booked_late',
      offerId: 'offer_ananya_1',
      mentorId: 'ananya',
      startTime: now + 50 * MINUTE,
      endTime: now + 110 * MINUTE,
      durationMinutes: 60,
      status: 'booked',
      bookingId: 'BK-1004',
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_ananya_2 (2 open slots)
    {
      id: 'slot_seed_open_2',
      offerId: 'offer_ananya_2',
      mentorId: 'ananya',
      startTime: now + 3 * HOUR,
      endTime: now + 4 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },
    {
      id: 'slot_seed_ananya_2_open2',
      offerId: 'offer_ananya_2',
      mentorId: 'ananya',
      startTime: now + 4 * DAY + 4 * HOUR,
      endTime: now + 4 * DAY + 5 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },

    // Offer: offer_ananya_3 (1 open slot on Day 6)
    {
      id: 'slot_seed_open_6',
      offerId: 'offer_ananya_3',
      mentorId: 'ananya',
      startTime: now + 6 * DAY + 1 * HOUR,
      endTime: now + 6 * DAY + 2 * HOUR,
      durationMinutes: 60,
      status: 'open',
      bookingId: null,
      createdAt: now - 1 * DAY,
    },
  ];

  const bookings = [
    {
      id: 'BK-1001',
      offerId: 'offer_priya_1',
      slotId: 'slot_seed_past_1',
      mentorId: 'priya',
      learnerId: 'aarav',
      creditCost: 2,
      status: BOOKING_STATUS.COMPLETED,
      createdAt: now - 2 * DAY,
      completedAt: now - 1 * DAY - 1 * HOUR,
      cancelledAt: null,
      cancellationPolicy: null,
      rating: 5,
      ratedAt: now - 1 * DAY,
    },
    {
      id: 'BK-1002',
      offerId: 'offer_rohan_1',
      slotId: 'slot_seed_past_2',
      mentorId: 'rohan',
      learnerId: 'priya',
      creditCost: 1,
      status: BOOKING_STATUS.COMPLETED,
      createdAt: now - 3 * DAY,
      completedAt: now - 2 * DAY - 2 * HOUR,
      cancelledAt: null,
      cancellationPolicy: null,
      rating: null,
      ratedAt: null,
    },
    {
      id: 'BK-1003',
      offerId: 'offer_aarav_1',
      slotId: 'slot_seed_active_1',
      mentorId: 'aarav',
      learnerId: 'rohan',
      creditCost: 2,
      status: BOOKING_STATUS.BOOKED,
      createdAt: now - 18 * HOUR,
      completedAt: null,
      cancelledAt: null,
      cancellationPolicy: null,
      rating: null,
      ratedAt: null,
    },
    {
      id: 'BK-1004',
      offerId: 'offer_ananya_1',
      slotId: 'slot_seed_booked_late',
      mentorId: 'ananya',
      learnerId: 'aarav',
      creditCost: 2,
      status: BOOKING_STATUS.BOOKED,
      createdAt: now - 6 * HOUR,
      completedAt: null,
      cancelledAt: null,
      cancellationPolicy: null,
      rating: null,
      ratedAt: null,
    },
    {
      id: 'BK-1005',
      offerId: 'offer_priya_2',
      slotId: 'slot_seed_booked_free',
      mentorId: 'priya',
      learnerId: 'ananya',
      creditCost: 2,
      status: BOOKING_STATUS.BOOKED,
      createdAt: now - 4 * HOUR,
      completedAt: null,
      cancelledAt: null,
      cancellationPolicy: null,
      rating: null,
      ratedAt: null,
    },
  ];

  const ledger = [
    {
      id: 'led_seed_1',
      memberId: 'aarav',
      amount: -2,
      type: 'booking_debit',
      bookingId: 'BK-1001',
      slotId: 'slot_seed_past_1',
      offerId: 'offer_priya_1',
      sessionTitle: 'Python Data Wrangling & Vectorization',
      description: 'Booked "Python Data Wrangling & Vectorization" with Priya Verma (BK-1001)',
      createdAt: now - 2 * DAY,
    },
    {
      id: 'led_seed_2',
      memberId: 'priya',
      amount: 2,
      type: 'session_earned',
      bookingId: 'BK-1001',
      slotId: 'slot_seed_past_1',
      offerId: 'offer_priya_1',
      sessionTitle: 'Python Data Wrangling & Vectorization',
      description: 'Earned from completing "Python Data Wrangling & Vectorization" for Aarav Sharma (BK-1001)',
      createdAt: now - 1 * DAY - 1 * HOUR,
    },
    {
      id: 'led_seed_3',
      memberId: 'priya',
      amount: -1,
      type: 'booking_debit',
      bookingId: 'BK-1002',
      slotId: 'slot_seed_past_2',
      offerId: 'offer_rohan_1',
      sessionTitle: 'Figma Auto-Layout & Component Audit',
      description: 'Booked "Figma Auto-Layout & Component Audit" with Rohan Gupta (BK-1002)',
      createdAt: now - 3 * DAY,
    },
    {
      id: 'led_seed_4',
      memberId: 'rohan',
      amount: 1,
      type: 'session_earned',
      bookingId: 'BK-1002',
      slotId: 'slot_seed_past_2',
      offerId: 'offer_rohan_1',
      sessionTitle: 'Figma Auto-Layout & Component Audit',
      description: 'Earned from completing "Figma Auto-Layout & Component Audit" for Priya Verma (BK-1002)',
      createdAt: now - 2 * DAY - 2 * HOUR,
    },
    {
      id: 'led_seed_5',
      memberId: 'rohan',
      amount: -2,
      type: 'booking_debit',
      bookingId: 'BK-1003',
      slotId: 'slot_seed_active_1',
      offerId: 'offer_aarav_1',
      sessionTitle: 'React State & Custom Hooks Workshop',
      description: 'Booked "React State & Custom Hooks Workshop" with Aarav Sharma (BK-1003)',
      createdAt: now - 18 * HOUR,
    },
    {
      id: 'led_seed_6',
      memberId: 'aarav',
      amount: -2,
      type: 'booking_debit',
      bookingId: 'BK-1004',
      slotId: 'slot_seed_booked_late',
      offerId: 'offer_ananya_1',
      sessionTitle: 'PostgreSQL Indexing & Query Plans',
      description: 'Booked "PostgreSQL Indexing & Query Plans" with Ananya Nair (BK-1004)',
      createdAt: now - 6 * HOUR,
    },
    {
      id: 'led_seed_7',
      memberId: 'ananya',
      amount: -2,
      type: 'booking_debit',
      bookingId: 'BK-1005',
      slotId: 'slot_seed_booked_free',
      offerId: 'offer_priya_2',
      sessionTitle: 'Exploratory Data Analysis in Pandas',
      description: 'Booked "Exploratory Data Analysis in Pandas" with Priya Verma (BK-1005)',
      createdAt: now - 4 * HOUR,
    },
  ];

  return {
    version: STORE_VERSION,
    activeMemberId: DEMO_MEMBERS[0].id,
    members: DEMO_MEMBERS,
    offers,
    slots,
    bookings,
    ledger,
    seededAt: now,
  };
}

export function getMemberLedger(state, memberId) {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Core Invariant:
 * Wallet balance ALWAYS equals 10 starting credits + sum of ledger entries.
 */
export function getMemberBalance(state, memberId) {
  const ledgerSum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return STARTING_CREDITS + ledgerSum;
}

export function getMemberActiveBookingsCount(state, memberId) {
  return state.bookings.filter(
    (b) => b.learnerId === memberId && b.status === BOOKING_STATUS.BOOKED
  ).length;
}

export function getMemberWalletSummary(state, memberId) {
  const entries = getMemberLedger(state, memberId);
  const ledgerNet = entries.reduce((sum, e) => sum + e.amount, 0);
  const balance = STARTING_CREDITS + ledgerNet;

  const inEscrow = state.bookings
    .filter((b) => b.learnerId === memberId && b.status === BOOKING_STATUS.BOOKED)
    .reduce((sum, b) => sum + b.creditCost, 0);

  const pendingEarnings = state.bookings
    .filter((b) => b.mentorId === memberId && b.status === BOOKING_STATUS.BOOKED)
    .reduce((sum, b) => sum + b.creditCost, 0);

  const totalEarned = entries
    .filter((e) => e.type === 'session_earned')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalRefunds = entries
    .filter((e) => e.type === 'cancellation_refund')
    .reduce((sum, e) => sum + e.amount, 0);

  return {
    startingCredits: STARTING_CREDITS,
    ledgerNet,
    balance,
    inEscrow,
    pendingEarnings,
    totalEarned,
    totalRefunds,
  };
}

function findMentorScheduleConflict(state, memberId, startTime, endTime) {
  const mentorConflict = state.slots.find(
    (s) =>
      s.mentorId === memberId &&
      (s.status === 'open' || s.status === 'booked') &&
      intervalsOverlap(s.startTime, s.endTime, startTime, endTime)
  );
  if (mentorConflict) {
    const offer = getOfferById(state, mentorConflict.offerId);
    return { slot: mentorConflict, title: offer ? offer.title : 'Mentoring slot' };
  }
  return findActiveSessionConflict(state, memberId, startTime, endTime);
}

function findActiveSessionConflict(state, memberId, startTime, endTime, ignoreSlotId = null) {
  const activeBookings = state.bookings.filter(
    (b) =>
      b.status === BOOKING_STATUS.BOOKED &&
      (b.learnerId === memberId || b.mentorId === memberId)
  );
  for (const booking of activeBookings) {
    const slot = getSlotById(state, booking.slotId);
    if (
      slot &&
      slot.id !== ignoreSlotId &&
      intervalsOverlap(slot.startTime, slot.endTime, startTime, endTime)
    ) {
      const offer = getOfferById(state, booking.offerId);
      return { slot, title: offer ? offer.title : 'Active session' };
    }
  }
  return null;
}

/**
 * Spec Booking Rules (blocks with clear message):
 * (a) insufficient credits
 * (b) slot taken or in past
 * (c) 3 active bookings already
 * (d) overlapping active session time
 * (e) booking own offer
 */
export function canBookSlot(state, slotId, learnerId, now = Date.now()) {
  const learner = getMemberById(state, learnerId);
  if (!learner) {
    return { ok: false, reason: 'Active member not found.' };
  }
  const slot = getSlotById(state, slotId);
  if (!slot) {
    return { ok: false, reason: 'Slot not found.' };
  }
  const offer = getOfferById(state, slot.offerId);
  if (!offer) {
    return { ok: false, reason: 'Skill offer not found.' };
  }

  // (e) No self-booking
  if (offer.mentorId === learnerId) {
    return { ok: false, reason: 'You cannot book your own skill offer.' };
  }

  // (b) Slot taken or in past
  if (slot.status !== 'open') {
    return { ok: false, reason: `This slot is already ${slot.status}.` };
  }
  if (slot.startTime <= now) {
    return { ok: false, reason: 'This slot is in the past and can no longer be booked.' };
  }

  // (c) Max 3 active bookings as learner
  const activeCount = getMemberActiveBookingsCount(state, learnerId);
  if (activeCount >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      reason: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings.`,
    };
  }

  // (a) Insufficient credits
  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      reason: `Insufficient credits: requires ${offer.creditCost} cr, you have ${balance} cr.`,
    };
  }

  // (d) Overlapping active session time
  const conflict = findActiveSessionConflict(state, learnerId, slot.startTime, slot.endTime, slot.id);
  if (conflict) {
    return {
      ok: false,
      reason: `Overlapping active session time with "${conflict.title}".`,
    };
  }

  return { ok: true, reason: null };
}

/**
 * Cancellation rules:
 * - Only if status === 'Booked'
 * - >= 2h before start: 100% refund
 * - < 2h before start: Math.floor(cost * 0.5) refund
 */
export function getCancellationPreview(state, bookingId, actorId, now = Date.now()) {
  const booking = getBookingById(state, bookingId);
  if (!booking) {
    return { ok: false, reason: 'Booking not found.' };
  }
  if (booking.status !== BOOKING_STATUS.BOOKED) {
    return { ok: false, reason: `Cannot cancel: booking status is ${booking.status}.` };
  }
  const slot = getSlotById(state, booking.slotId);
  if (!slot) {
    return { ok: false, reason: 'Associated slot not found.' };
  }
  if (booking.learnerId !== actorId && booking.mentorId !== actorId) {
    return { ok: false, reason: 'Only the learner or mentor on this booking can cancel it.' };
  }

  const msUntilStart = slot.startTime - now;
  const isFullRefund = msUntilStart >= FREE_CANCELLATION_WINDOW_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);

  return {
    ok: true,
    reason: null,
    policy: isFullRefund ? 'full_refund_ge_2h' : 'half_refund_lt_2h',
    isFullRefund,
    refundAmount,
    msUntilStart,
  };
}

/**
 * Completion rules:
 * - Mark Booked as Completed only after start time (never if Cancelled or before start time)
 * - Only the mentor can mark the session completed
 */
export function canCompleteBooking(state, bookingId, actorId, now = Date.now()) {
  const booking = getBookingById(state, bookingId);
  if (!booking) {
    return { ok: false, reason: 'Booking not found.' };
  }
  if (booking.status !== BOOKING_STATUS.BOOKED) {
    return { ok: false, reason: `Cannot complete: booking is ${booking.status}.` };
  }
  if (booking.mentorId !== actorId) {
    return { ok: false, reason: 'Only the mentor can mark this session completed.' };
  }
  const slot = getSlotById(state, booking.slotId);
  if (!slot) {
    return { ok: false, reason: 'Associated slot not found.' };
  }
  if (now < slot.startTime) {
    return { ok: false, reason: 'Cannot mark Completed before the scheduled start time.' };
  }
  return { ok: true, reason: null };
}

export function canRateBooking(state, bookingId, actorId) {
  const booking = getBookingById(state, bookingId);
  if (!booking) {
    return { ok: false, reason: 'Booking not found.' };
  }
  if (booking.status !== BOOKING_STATUS.COMPLETED) {
    return { ok: false, reason: 'Only Completed sessions can be rated.' };
  }
  if (booking.learnerId !== actorId) {
    return { ok: false, reason: 'Only the learner can rate this session.' };
  }
  if (booking.rating !== null && booking.rating !== undefined) {
    return { ok: false, reason: 'You have already rated this session.' };
  }
  return { ok: true, reason: null };
}

/**
 * Mentor Desk Offer + Slots validation:
 * - Valid title (>=3 chars), category, level (Beginner/Intermediate/Advanced),
 *   durationMinutes (30 or 60 only), creditCost (1-5 integer)
 * - At least 1 slot (>= 1 slot), each future within next 7 days, no self-overlap or mentor conflict
 */
export function canCreateOffer(state, mentorId, input, now = Date.now()) {
  const mentor = getMemberById(state, mentorId);
  if (!mentor) {
    return { ok: false, reason: 'Mentor not found.' };
  }

  const title = (input.title || '').trim();
  const description = (input.description || '').trim();
  const category = (input.category || '').trim();
  const level = (input.level || '').trim();
  const durationMinutes = Number(input.durationMinutes);
  const creditCost = Number(input.creditCost);
  const slotStarts = Array.isArray(input.slotStarts) ? input.slotStarts : [];

  if (title.length < 3) {
    return { ok: false, reason: 'Offer title must be at least 3 characters.' };
  }
  if (!SKILL_CATEGORIES.includes(category)) {
    return { ok: false, reason: 'Please choose a valid skill category.' };
  }
  if (!SKILL_LEVELS.includes(level)) {
    return { ok: false, reason: 'Level must be Beginner, Intermediate, or Advanced.' };
  }
  if (!ALLOWED_DURATIONS_MIN.includes(durationMinutes)) {
    return { ok: false, reason: 'Duration must be strictly 30 or 60 minutes.' };
  }
  if (!Number.isInteger(creditCost) || creditCost < MIN_CREDIT_COST || creditCost > MAX_CREDIT_COST) {
    return { ok: false, reason: 'Credit cost must be a whole number between 1 and 5.' };
  }
  if (slotStarts.length < 1) {
    return { ok: false, reason: 'Add at least 1 open slot for this skill offer.' };
  }

  const maxHorizon = now + BOOKING_HORIZON_DAYS * DAY;
  const normalizedSlots = [];

  for (let i = 0; i < slotStarts.length; i += 1) {
    const startTime = Number(slotStarts[i]);
    if (!Number.isFinite(startTime) || startTime <= now) {
      return { ok: false, reason: `Slot #${i + 1} must be scheduled in the future.` };
    }
    if (startTime > maxHorizon) {
      return {
        ok: false,
        reason: `Slot #${i + 1} must be within the next ${BOOKING_HORIZON_DAYS} days.`,
      };
    }
    const endTime = startTime + durationMinutes * MINUTE;

    // Check overlap against existing mentor schedule
    const existingConflict = findMentorScheduleConflict(state, mentorId, startTime, endTime);
    if (existingConflict) {
      return {
        ok: false,
        reason: `Slot #${i + 1} overlaps with "${existingConflict.title}".`,
      };
    }

    // Check overlap against earlier slots in this same offer batch
    const batchConflict = normalizedSlots.find((ns) =>
      intervalsOverlap(ns.startTime, ns.endTime, startTime, endTime)
    );
    if (batchConflict) {
      return {
        ok: false,
        reason: `Slot #${i + 1} overlaps with another slot in this offer.`,
      };
    }

    normalizedSlots.push({ startTime, endTime, durationMinutes });
  }

  return {
    ok: true,
    reason: null,
    normalized: {
      title,
      description: description || 'Peer mentoring session on SkillSwap.',
      category,
      level,
      durationMinutes,
      creditCost,
      slots: normalizedSlots,
    },
  };
}

// ============================================================================
// Pure State Transitions
// ============================================================================

export function switchActiveMember(state, memberId) {
  const member = getMemberById(state, memberId);
  if (!member) {
    return { ok: false, state, error: 'Selected member does not exist.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      activeMemberId: member.id,
    },
    message: `Switched active member to ${member.name}.`,
  };
}

export function createOffer(state, mentorId, input, now = Date.now()) {
  const check = canCreateOffer(state, mentorId, input, now);
  if (!check.ok) {
    return { ok: false, state, error: check.reason };
  }

  const offerId = makeId('offer', now);
  const newOffer = {
    id: offerId,
    mentorId,
    title: check.normalized.title,
    category: check.normalized.category,
    level: check.normalized.level,
    durationMinutes: check.normalized.durationMinutes,
    creditCost: check.normalized.creditCost,
    description: check.normalized.description,
    ratingSum: 0,
    ratingCount: 0,
    createdAt: now,
  };

  const newSlots = check.normalized.slots.map((s, idx) => ({
    id: `${makeId('slot', now)}-${idx + 1}`,
    offerId,
    mentorId,
    startTime: s.startTime,
    endTime: s.endTime,
    durationMinutes: s.durationMinutes,
    status: 'open',
    bookingId: null,
    createdAt: now,
  }));

  return {
    ok: true,
    state: {
      ...state,
      offers: [newOffer, ...state.offers],
      slots: [...newSlots, ...state.slots],
    },
    message: `Published "${newOffer.title}" with ${newSlots.length} open slot${newSlots.length > 1 ? 's' : ''}.`,
  };
}

export function withdrawOpenSlot(state, mentorId, slotId) {
  const slot = getSlotById(state, slotId);
  if (!slot) {
    return { ok: false, state, error: 'Slot not found.' };
  }
  if (slot.mentorId !== mentorId) {
    return { ok: false, state, error: 'You can only withdraw your own slots.' };
  }
  if (slot.status !== 'open') {
    return { ok: false, state, error: 'Only unbooked open slots can be withdrawn.' };
  }

  return {
    ok: true,
    state: {
      ...state,
      slots: state.slots.map((s) => (s.id === slotId ? { ...s, status: 'cancelled' } : s)),
    },
    message: 'Withdrew open slot.',
  };
}

export function bookSlot(state, slotId, learnerId, now = Date.now()) {
  const check = canBookSlot(state, slotId, learnerId, now);
  if (!check.ok) {
    return { ok: false, state, error: check.reason };
  }

  const slot = getSlotById(state, slotId);
  const offer = getOfferById(state, slot.offerId);
  const mentor = getMemberById(state, offer.mentorId);
  const bookingId = makeId('BK', now);

  const newBooking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    mentorId: offer.mentorId,
    learnerId,
    creditCost: offer.creditCost,
    status: BOOKING_STATUS.BOOKED,
    createdAt: now,
    completedAt: null,
    cancelledAt: null,
    cancellationPolicy: null,
    rating: null,
    ratedAt: null,
  };

  const debitEntry = {
    id: makeId('led', now),
    memberId: learnerId,
    amount: -offer.creditCost,
    type: 'booking_debit',
    bookingId,
    slotId: slot.id,
    offerId: offer.id,
    sessionTitle: offer.title,
    description: `Booked "${offer.title}" with ${mentor ? mentor.name : 'Mentor'} (${bookingId})`,
    createdAt: now,
  };

  return {
    ok: true,
    bookingId,
    state: {
      ...state,
      slots: state.slots.map((s) =>
        s.id === slotId ? { ...s, status: 'booked', bookingId } : s
      ),
      bookings: [newBooking, ...state.bookings],
      ledger: [debitEntry, ...state.ledger],
    },
    message: `Confirmed booking ${bookingId} for "${offer.title}" (-${offer.creditCost} cr).`,
  };
}

export function cancelBooking(state, bookingId, actorId, now = Date.now()) {
  const preview = getCancellationPreview(state, bookingId, actorId, now);
  if (!preview.ok) {
    return { ok: false, state, error: preview.reason };
  }

  const booking = getBookingById(state, bookingId);
  const slot = getSlotById(state, booking.slotId);
  const offer = getOfferById(state, booking.offerId);
  const title = offer ? offer.title : 'Session';

  const refundEntry = {
    id: makeId('led_ref', now),
    memberId: booking.learnerId,
    amount: preview.refundAmount,
    type: 'cancellation_refund',
    bookingId: booking.id,
    slotId: booking.slotId,
    offerId: booking.offerId,
    sessionTitle: title,
    description: preview.isFullRefund
      ? `Full refund (>=2h notice) for "${title}" (${booking.id})`
      : `Partial refund (<2h notice, 50% floored) for "${title}" (${booking.id})`,
    createdAt: now,
  };

  return {
    ok: true,
    state: {
      ...state,
      slots: state.slots.map((s) =>
        s.id === slot.id ? { ...s, status: 'open', bookingId: null } : s
      ),
      bookings: state.bookings.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              status: BOOKING_STATUS.CANCELLED,
              cancelledAt: now,
              cancellationPolicy: preview.policy,
            }
          : b
      ),
      ledger: [refundEntry, ...state.ledger],
    },
    message: preview.isFullRefund
      ? `Cancelled ${booking.id} (>=2h notice). Refunded ${preview.refundAmount} cr and freed slot.`
      : `Cancelled ${booking.id} (<2h notice). Refunded ${preview.refundAmount} cr (50% floored) and freed slot.`,
  };
}

export function completeBooking(state, bookingId, actorId, now = Date.now()) {
  const check = canCompleteBooking(state, bookingId, actorId, now);
  if (!check.ok) {
    return { ok: false, state, error: check.reason };
  }

  const booking = getBookingById(state, bookingId);
  const slot = getSlotById(state, booking.slotId);
  const offer = getOfferById(state, booking.offerId);
  const learner = getMemberById(state, booking.learnerId);
  const title = offer ? offer.title : 'Session';

  const earnedEntry = {
    id: makeId('led_earn', now),
    memberId: booking.mentorId,
    amount: booking.creditCost,
    type: 'session_earned',
    bookingId: booking.id,
    slotId: booking.slotId,
    offerId: booking.offerId,
    sessionTitle: title,
    description: `Earned from completing "${title}" for ${learner ? learner.name : 'Learner'} (${booking.id})`,
    createdAt: now,
  };

  return {
    ok: true,
    state: {
      ...state,
      slots: state.slots.map((s) =>
        s.id === slot.id ? { ...s, status: 'completed' } : s
      ),
      bookings: state.bookings.map((b) =>
        b.id === booking.id
          ? { ...b, status: BOOKING_STATUS.COMPLETED, completedAt: now }
          : b
      ),
      ledger: [earnedEntry, ...state.ledger],
    },
    message: `Marked ${booking.id} Completed! +${booking.creditCost} cr credited to your wallet.`,
  };
}

export function rateBooking(state, bookingId, actorId, ratingScore, now = Date.now()) {
  const check = canRateBooking(state, bookingId, actorId);
  if (!check.ok) {
    return { ok: false, state, error: check.reason };
  }

  const score = Number(ratingScore);
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return { ok: false, state, error: 'Rating must be a whole number between 1 and 5.' };
  }

  const booking = getBookingById(state, bookingId);
  const offer = getOfferById(state, booking.offerId);

  return {
    ok: true,
    state: {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === booking.id ? { ...b, rating: score, ratedAt: now } : b
      ),
      offers: state.offers.map((o) =>
        o.id === booking.offerId
          ? {
              ...o,
              ratingSum: (o.ratingSum || 0) + score,
              ratingCount: (o.ratingCount || 0) + 1,
            }
          : o
      ),
    },
    message: `Rated "${offer ? offer.title : 'Session'}" ${score}/5 stars.`,
  };
}
