import { describe, expect, it } from 'vitest';
import {
  ALLOWED_DURATIONS_MIN,
  DEMO_MEMBERS,
  FREE_CANCELLATION_WINDOW_MS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  ROLL_NUMBER,
  SKILL_LEVELS,
  STARTING_CREDITS,
  bookSlot,
  canBookSlot,
  canCompleteBooking,
  cancelBooking,
  completeBooking,
  createSeedState,
  createSlot,
  getEffectiveSlotStatus,
  getMemberBalance,
  switchActiveMember,
  withdrawOpenSlot,
} from './skillSwapRules';

const NOW = 1_797_326_194_000; // Fixed reference timestamp for deterministic rule tests
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

function assertAllBalancesEqualFormula(state) {
  for (const member of state.members) {
    const sum = state.ledger
      .filter((e) => e.memberId === member.id)
      .reduce((acc, e) => acc + e.amount, 0);
    expect(getMemberBalance(state, member.id)).toBe(STARTING_CREDITS + sum);
  }
}

describe('skillSwapRules centralized store & rules', () => {
  it('exposes roll number 2603001052 and 4 demo members with valid seed balances', () => {
    expect(ROLL_NUMBER).toBe('2603001052');
    expect(DEMO_MEMBERS).toHaveLength(4);

    const state = createSeedState(NOW);
    assertAllBalancesEqualFormula(state);
    expect(getMemberBalance(state, 'aarav')).toBe(6);
    expect(getMemberBalance(state, 'priya')).toBe(11);
    expect(getMemberBalance(state, 'rohan')).toBe(9);
    expect(getMemberBalance(state, 'ananya')).toBe(8);
  });

  it('switches active member context cleanly', () => {
    const state = createSeedState(NOW);
    const res = switchActiveMember(state, 'priya');
    expect(res.ok).toBe(true);
    expect(res.state.activeMemberId).toBe('priya');
  });

  it('enforces slot creation rules (30/60 min durations, 1-5 credits, valid level, future startTime, no overlap)', () => {
    const state = createSeedState(NOW);

    // Every seed slot strictly obeys 30 or 60 min duration, 1-5 credits, valid level & rating
    expect(ALLOWED_DURATIONS_MIN).toEqual([30, 60]);
    for (const slot of state.slots) {
      expect([30, 60]).toContain(slot.durationMinutes);
      expect(slot.creditCost).toBeGreaterThanOrEqual(MIN_CREDIT_COST);
      expect(slot.creditCost).toBeLessThanOrEqual(MAX_CREDIT_COST);
      expect(SKILL_LEVELS).toContain(slot.level);
      expect(typeof slot.rating).toBe('number');
    }

    // Reject 45-minute duration
    const dur45Res = createSlot(
      state,
      'aarav',
      {
        title: 'Invalid 45m Slot',
        category: 'Engineering',
        level: 'Beginner',
        startTime: NOW + 8 * HOUR,
        durationMinutes: 45,
        creditCost: 2,
      },
      NOW
    );
    expect(dur45Res.ok).toBe(false);

    // Reject credit cost outside 1-5
    const cost6Res = createSlot(
      state,
      'aarav',
      {
        title: 'Invalid Cost Slot',
        category: 'Engineering',
        level: 'Beginner',
        startTime: NOW + 8 * HOUR,
        durationMinutes: 30,
        creditCost: 6,
      },
      NOW
    );
    expect(cost6Res.ok).toBe(false);

    // Reject past slot
    const pastRes = createSlot(
      state,
      'aarav',
      {
        title: 'Past Slot',
        category: 'Engineering',
        level: 'Beginner',
        startTime: NOW - 10 * MINUTE,
        durationMinutes: 30,
        creditCost: 1,
      },
      NOW
    );
    expect(pastRes.ok).toBe(false);

    // Reject overlapping slot with Aarav's existing open slot at NOW + 4h..4h30m
    const overlapRes = createSlot(
      state,
      'aarav',
      {
        title: 'Overlapping Slot',
        category: 'Engineering',
        level: 'Intermediate',
        startTime: NOW + 4 * HOUR + 10 * MINUTE,
        durationMinutes: 30,
        creditCost: 2,
      },
      NOW
    );
    expect(overlapRes.ok).toBe(false);

    // Accept valid future slot
    const okRes = createSlot(
      state,
      'aarav',
      {
        title: 'Testing React Hooks',
        category: 'Engineering',
        level: 'Advanced',
        startTime: NOW + 8 * HOUR,
        durationMinutes: 60,
        creditCost: 2,
      },
      NOW
    );
    expect(okRes.ok).toBe(true);
    expect(okRes.state.slots[0].status).toBe('open');
    expect(okRes.state.slots[0].level).toBe('Advanced');
    expect(okRes.state.slots[0].rating).toBe(4.9);
  });

  it('enforces booking rules (no self-booking, no expired slots, checks balance) and debits ledger', () => {
    const state = createSeedState(NOW);

    // Aarav cannot book his own slot
    const selfCheck = canBookSlot(state, 'slot_seed_open_3', 'aarav', NOW);
    expect(selfCheck.ok).toBe(false);

    // Priya books Rohan's open slot (cost 2, starts at +90m)
    const bookRes = bookSlot(state, 'slot_seed_open_1', 'priya', NOW);
    expect(bookRes.ok).toBe(true);
    expect(getMemberBalance(bookRes.state, 'priya')).toBe(9);
    assertAllBalancesEqualFormula(bookRes.state);

    // Cannot book an expired slot when time advances past its startTime
    const later = NOW + 2 * HOUR;
    expect(getEffectiveSlotStatus(state.slots.find((s) => s.id === 'slot_seed_open_1'), later)).toBe(
      'expired'
    );
    const expiredCheck = canBookSlot(state, 'slot_seed_open_1', 'ananya', later);
    expect(expiredCheck.ok).toBe(false);
  });

  it('applies >=2h free cancellation vs <2h late cancellation fee accurately', () => {
    const state = createSeedState(NOW);

    // Free cancel: Ananya cancels booking_seed_booked_free (starts in +5h >= 2h)
    const freeRes = cancelBooking(state, 'booking_seed_booked_free', 'ananya', NOW);
    expect(freeRes.ok).toBe(true);
    expect(getMemberBalance(freeRes.state, 'ananya')).toBe(10); // 8 + 2 refund
    expect(getMemberBalance(freeRes.state, 'priya')).toBe(11); // unchanged
    assertAllBalancesEqualFormula(freeRes.state);

    // Late cancel: Aarav cancels booking_seed_booked_late (starts in +50m < 2h)
    expect(50 * MINUTE < FREE_CANCELLATION_WINDOW_MS).toBe(true);
    const lateRes = cancelBooking(state, 'booking_seed_booked_late', 'aarav', NOW);
    expect(lateRes.ok).toBe(true);
    expect(getMemberBalance(lateRes.state, 'aarav')).toBe(7); // 6 + 1 partial refund (1 cr fee)
    expect(getMemberBalance(lateRes.state, 'ananya')).toBe(9); // 8 + 1 late cancel compensation
    assertAllBalancesEqualFormula(lateRes.state);
  });

  it('allows mentor completion only at/after startTime and releases credits to mentor', () => {
    const state = createSeedState(NOW);

    // Too early for future booking
    const earlyCheck = canCompleteBooking(state, 'booking_seed_booked_free', 'priya', NOW);
    expect(earlyCheck.ok).toBe(false);

    // Learner cannot complete
    const learnerCheck = canCompleteBooking(state, 'booking_seed_active_1', 'rohan', NOW);
    expect(learnerCheck.ok).toBe(false);

    // Mentor Aarav completes active session (started 20m ago)
    const completeRes = completeBooking(state, 'booking_seed_active_1', 'aarav', NOW);
    expect(completeRes.ok).toBe(true);
    expect(getMemberBalance(completeRes.state, 'aarav')).toBe(8); // 6 + 2 earned
    expect(getMemberBalance(completeRes.state, 'rohan')).toBe(9); // already debited 2 on booking
    assertAllBalancesEqualFormula(completeRes.state);
  });

  it('allows mentor to withdraw an unbooked open slot', () => {
    const state = createSeedState(NOW);
    const res = withdrawOpenSlot(state, 'aarav', 'slot_seed_open_3');
    expect(res.ok).toBe(true);
    expect(res.state.slots.find((s) => s.id === 'slot_seed_open_3').status).toBe('cancelled');
  });
});
