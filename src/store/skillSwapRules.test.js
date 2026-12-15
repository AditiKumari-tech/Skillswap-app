import { describe, expect, it } from 'vitest';
import {
  ALLOWED_DURATIONS_MIN,
  BOOKING_STATUS,
  DEMO_MEMBERS,
  MAX_ACTIVE_BOOKINGS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  ROLL_NUMBER,
  SKILL_LEVELS,
  STARTING_CREDITS,
  bookSlot,
  canBookSlot,
  canCompleteBooking,
  canRateBooking,
  cancelBooking,
  completeBooking,
  createOffer,
  createSeedState,
  getMemberBalance,
  getOfferAverageRating,
  getOfferOpenSlots,
  rateBooking,
  switchActiveMember,
  withdrawOpenSlot,
} from './skillSwapRules';

const NOW = 1_797_326_194_000;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function assertAllBalancesEqualFormula(state) {
  for (const member of state.members) {
    const sum = state.ledger
      .filter((e) => e.memberId === member.id)
      .reduce((acc, e) => acc + e.amount, 0);
    expect(getMemberBalance(state, member.id)).toBe(STARTING_CREDITS + sum);
  }
}

describe('SkillSwap Specification Compliance', () => {
  it('seeds 12+ offers with valid levels, 30/60 min durations, 1-5 credits, 7-day slots, and Fully Booked offers', () => {
    expect(ROLL_NUMBER).toBe('2603001052');
    expect(DEMO_MEMBERS).toHaveLength(4);
    expect(ALLOWED_DURATIONS_MIN).toEqual([30, 60]);

    const state = createSeedState(NOW);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);
    assertAllBalancesEqualFormula(state);

    for (const offer of state.offers) {
      expect([30, 60]).toContain(offer.durationMinutes);
      expect(offer.creditCost).toBeGreaterThanOrEqual(MIN_CREDIT_COST);
      expect(offer.creditCost).toBeLessThanOrEqual(MAX_CREDIT_COST);
      expect(SKILL_LEVELS).toContain(offer.level);
      expect(getOfferAverageRating(offer)).toBeGreaterThan(0);
    }

    // Open slots should fall within next 7 days
    const openSlots = state.slots.filter((s) => s.status === 'open');
    expect(openSlots.length).toBeGreaterThan(0);
    for (const slot of openSlots) {
      expect(slot.startTime).toBeGreaterThan(NOW);
      expect(slot.startTime).toBeLessThanOrEqual(NOW + 7 * DAY);
      expect([30, 60]).toContain(slot.durationMinutes);
    }

    // At least one offer has 0 open slots ("Fully Booked")
    const fullyBookedOffers = state.offers.filter(
      (o) => getOfferOpenSlots(state, o.id, NOW).length === 0
    );
    expect(fullyBookedOffers.length).toBeGreaterThanOrEqual(1);
  });

  it('blocks booking for all 5 forbidden conditions (a-e) and succeeds with unique booking ID & immediate debit', () => {
    const state = createSeedState(NOW);

    // (e) Self-booking blocked
    expect(canBookSlot(state, 'slot_seed_open_3', 'aarav', NOW).ok).toBe(false);

    // (b) Slot already taken or in the past blocked
    expect(canBookSlot(state, 'slot_seed_active_1', 'priya', NOW).ok).toBe(false);
    expect(canBookSlot(state, 'slot_seed_open_1', 'priya', NOW + 2 * HOUR).ok).toBe(false);

    // (a) Insufficient credits blocked (Ananya has 8 cr; create a 5-cr + 4-cr test or drain Ananya)
    const b1 = bookSlot(state, 'slot_seed_ananya_2_open2', 'priya', NOW); // cost 4 -> priya 11 - 4 = 7
    expect(b1.ok).toBe(true);
    expect(b1.bookingId).toMatch(/^BK-/);
    expect(getMemberBalance(b1.state, 'priya')).toBe(7);

    // Confirm slot is locked (taken)
    expect(canBookSlot(b1.state, 'slot_seed_ananya_2_open2', 'rohan', NOW).ok).toBe(false);

    // (d) Overlapping active session time blocked:
    // Priya now has booking on slot_seed_ananya_2_open2 (NOW + 4d + 4h .. +5h).
    // Create an overlapping slot by Rohan and verify Priya is blocked by overlap.
    const rohanOverlap = createOffer(
      b1.state,
      'rohan',
      {
        title: 'Overlap Check Offer',
        category: 'Design',
        level: 'Beginner',
        durationMinutes: 60,
        creditCost: 1,
        slotStarts: [NOW + 4 * DAY + 4 * HOUR + 30 * MINUTE],
      },
      NOW
    );
    expect(rohanOverlap.ok).toBe(true);
    const overlapSlotId = rohanOverlap.state.slots[0].id;
    const overlapCheck = canBookSlot(rohanOverlap.state, overlapSlotId, 'priya', NOW);
    expect(overlapCheck.ok).toBe(false);
    expect(overlapCheck.reason).toMatch(/Overlapping/i);

    // (c) Max 3 active bookings enforced:
    // Priya currently has 1 active booking (b1). Book 2 more to reach 3, then 4th must fail.
    const b2 = bookSlot(b1.state, 'slot_seed_open_3', 'priya', NOW); // cost 1 -> bal 6 (active 2)
    expect(b2.ok).toBe(true);
    const b3 = bookSlot(b2.state, 'slot_seed_open_1', 'priya', NOW); // cost 2 -> bal 4 (active 3)
    expect(b3.ok).toBe(true);
    const fourthCheck = canBookSlot(b3.state, 'slot_seed_open_5', 'priya', NOW);
    expect(fourthCheck.ok).toBe(false);
    expect(fourthCheck.reason).toMatch(new RegExp(String(MAX_ACTIVE_BOOKINGS)));

    // (a) Insufficient credits check: Rohan has 9 cr; book 5-cr slot_seed_open_6 -> 4 cr left, then 5-cr offer fails
    const rohanBook5 = bookSlot(state, 'slot_seed_open_6', 'rohan', NOW);
    expect(rohanBook5.ok).toBe(true);
    expect(getMemberBalance(rohanBook5.state, 'rohan')).toBe(4);
    const costlyOffer = createOffer(
      rohanBook5.state,
      'priya',
      {
        title: '5 Credit Masterclass',
        category: 'Data & AI',
        level: 'Advanced',
        durationMinutes: 60,
        creditCost: 5,
        slotStarts: [NOW + 5 * DAY],
      },
      NOW
    );
    expect(costlyOffer.ok).toBe(true);
    const insufCheck = canBookSlot(costlyOffer.state, costlyOffer.state.slots[0].id, 'rohan', NOW);
    expect(insufCheck.ok).toBe(false);
    expect(insufCheck.reason).toMatch(/Insufficient credits/i);

    assertAllBalancesEqualFormula(rohanBook5.state);
  });

  it('applies >=2h 100% refund and <2h Math.floor(cost * 0.5) refund, frees slot, and allows only Booked cancellations', () => {
    const state = createSeedState(NOW);

    // >= 2h before start: BK-1005 (cost 2, starts +5h) -> 100% refund (2 cr)
    const fullCancel = cancelBooking(state, 'BK-1005', 'ananya', NOW);
    expect(fullCancel.ok).toBe(true);
    expect(getMemberBalance(fullCancel.state, 'ananya')).toBe(10); // 8 + 2
    expect(
      fullCancel.state.slots.find((s) => s.id === 'slot_seed_booked_free').status
    ).toBe('open');
    expect(
      fullCancel.state.bookings.find((b) => b.id === 'BK-1005').status
    ).toBe(BOOKING_STATUS.CANCELLED);

    // Cannot cancel again once Cancelled
    expect(cancelBooking(fullCancel.state, 'BK-1005', 'ananya', NOW).ok).toBe(false);

    // < 2h before start: book a 3-credit offer from Priya starting in +115m (<2h, non-overlapping) and cancel -> Math.floor(3 * 0.5) = 1 cr refund
    const offer3 = createOffer(
      state,
      'priya',
      {
        title: 'Three Credit Short Notice',
        category: 'Data & AI',
        level: 'Intermediate',
        durationMinutes: 30,
        creditCost: 3,
        slotStarts: [NOW + 115 * MINUTE],
      },
      NOW
    );
    expect(offer3.ok).toBe(true);
    const slot3Id = offer3.state.slots[0].id;
    const book3 = bookSlot(offer3.state, slot3Id, 'ananya', NOW); // 8 - 3 = 5 cr
    expect(book3.ok).toBe(true);

    const lateCancel = cancelBooking(book3.state, book3.bookingId, 'ananya', NOW);
    expect(lateCancel.ok).toBe(true);
    expect(getMemberBalance(lateCancel.state, 'ananya')).toBe(6); // 5 + floor(3 * 0.5)=1
    expect(lateCancel.state.slots.find((s) => s.id === slot3Id).status).toBe('open');
    assertAllBalancesEqualFormula(lateCancel.state);
  });

  it('allows one rating (1-5) only after Completed and updates offer average rating', () => {
    const state = createSeedState(NOW);

    // BK-1002 is Completed and unrated (Rohan's offer_rohan_1: ratingSum 9.2, ratingCount 2 -> avg 4.6)
    expect(canRateBooking(state, 'BK-1002', 'priya').ok).toBe(true);
    // Cannot rate a Booked session
    expect(canRateBooking(state, 'BK-1005', 'ananya').ok).toBe(false);

    const rated = rateBooking(state, 'BK-1002', 'priya', 5, NOW);
    expect(rated.ok).toBe(true);
    const updatedOffer = rated.state.offers.find((o) => o.id === 'offer_rohan_1');
    expect(updatedOffer.ratingCount).toBe(3);
    expect(getOfferAverageRating(updatedOffer)).toBe(Number(((9.2 + 5) / 3).toFixed(2)));

    // Second rating blocked
    expect(rateBooking(rated.state, 'BK-1002', 'priya', 4, NOW).ok).toBe(false);
  });

  it('enforces Mentor Desk offer+slot validation, completion gating, and mentor payout only on completion', () => {
    const state = createSeedState(NOW);

    // Reject empty title, invalid duration (45), invalid credit (6), and 0 slots
    expect(
      createOffer(
        state,
        'aarav',
        {
          title: '  ',
          category: 'Engineering',
          level: 'Beginner',
          durationMinutes: 30,
          creditCost: 2,
          slotStarts: [NOW + 10 * HOUR],
        },
        NOW
      ).ok
    ).toBe(false);

    expect(
      createOffer(
        state,
        'aarav',
        {
          title: 'Bad Duration',
          category: 'Engineering',
          level: 'Beginner',
          durationMinutes: 45,
          creditCost: 2,
          slotStarts: [NOW + 10 * HOUR],
        },
        NOW
      ).ok
    ).toBe(false);

    expect(
      createOffer(
        state,
        'aarav',
        {
          title: 'No Slots Offer',
          category: 'Engineering',
          level: 'Beginner',
          durationMinutes: 30,
          creditCost: 2,
          slotStarts: [],
        },
        NOW
      ).ok
    ).toBe(false);

    // Valid offer with 2 slots
    const created = createOffer(
      state,
      'aarav',
      {
        title: 'React Query Patterns',
        category: 'Engineering',
        level: 'Intermediate',
        durationMinutes: 30,
        creditCost: 2,
        slotStarts: [NOW + 10 * HOUR, NOW + 2 * DAY + 10 * HOUR],
      },
      NOW
    );
    expect(created.ok).toBe(true);

    // Completion blocked before start time (BK-1005 starts in +5h)
    expect(canCompleteBooking(state, 'BK-1005', 'priya', NOW).ok).toBe(false);

    // Completion blocked if Cancelled
    const cancelled = cancelBooking(state, 'BK-1005', 'ananya', NOW);
    expect(canCompleteBooking(cancelled.state, 'BK-1005', 'priya', NOW + 10 * HOUR).ok).toBe(false);

    // Completion succeeds after start time (BK-1003 started 20m ago) and credits mentor + ledger entry
    const completed = completeBooking(state, 'BK-1003', 'aarav', NOW);
    expect(completed.ok).toBe(true);
    expect(getMemberBalance(completed.state, 'aarav')).toBe(8); // 6 + 2
    expect(
      completed.state.ledger.some(
        (e) => e.memberId === 'aarav' && e.type === 'session_earned' && e.bookingId === 'BK-1003'
      )
    ).toBe(true);
    assertAllBalancesEqualFormula(completed.state);
  });

  it('allows switching active member and withdrawing an open slot', () => {
    const state = createSeedState(NOW);
    const switched = switchActiveMember(state, 'ananya');
    expect(switched.ok).toBe(true);
    expect(switched.state.activeMemberId).toBe('ananya');

    const withdrawn = withdrawOpenSlot(state, 'aarav', 'slot_seed_open_3');
    expect(withdrawn.ok).toBe(true);
    expect(withdrawn.state.slots.find((s) => s.id === 'slot_seed_open_3').status).toBe('cancelled');
  });
});
