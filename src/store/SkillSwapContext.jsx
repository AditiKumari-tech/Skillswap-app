import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  STORAGE_KEY,
  STORE_VERSION,
  bookSlot as ruleBookSlot,
  cancelBooking as ruleCancelBooking,
  completeBooking as ruleCompleteBooking,
  createOffer as ruleCreateOffer,
  createSeedState,
  getMemberBalance,
  getMemberLedger,
  getMemberWalletSummary,
  rateBooking as ruleRateBooking,
  switchActiveMember as ruleSwitchActiveMember,
  withdrawOpenSlot as ruleWithdrawOpenSlot,
} from './skillSwapRules';

const SkillSwapContext = createContext(null);

function isValidStoreShape(parsed) {
  return (
    parsed &&
    typeof parsed === 'object' &&
    parsed.version === STORE_VERSION &&
    Array.isArray(parsed.members) &&
    parsed.members.length > 0 &&
    Array.isArray(parsed.offers) &&
    parsed.offers.length > 0 &&
    parsed.offers.every(
      (o) =>
        (o.durationMinutes === 30 || o.durationMinutes === 60) &&
        typeof o.level === 'string' &&
        o.creditCost >= 1 &&
        o.creditCost <= 5
    ) &&
    Array.isArray(parsed.slots) &&
    parsed.slots.every((s) => s.durationMinutes === 30 || s.durationMinutes === 60) &&
    Array.isArray(parsed.bookings) &&
    Array.isArray(parsed.ledger) &&
    typeof parsed.activeMemberId === 'string' &&
    parsed.members.some((m) => m.id === parsed.activeMemberId)
  );
}

export function loadPersistedState(now = Date.now()) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState(now);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!isValidStoreShape(parsed)) {
      const seed = createSeedState(now);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createSeedState(now);
  }
}

function persistState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/storage errors in restricted browser modes
  }
}

export function SkillSwapProvider({ children }) {
  const [state, setState] = useState(() => loadPersistedState(Date.now()));
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    persistState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const notify = useCallback((type, text) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  const runTransition = useCallback(
    (transitionFn) => {
      const currentNow = Date.now();
      setNow(currentNow);
      let outcome = null;
      setState((prev) => {
        outcome = transitionFn(prev, currentNow);
        return outcome.ok ? outcome.state : prev;
      });
      if (outcome) {
        if (outcome.ok && outcome.message) {
          notify('success', outcome.message);
        } else if (!outcome.ok && outcome.error) {
          notify('error', outcome.error);
        }
      }
      return outcome;
    },
    [notify]
  );

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === state.activeMemberId) || state.members[0],
    [state.members, state.activeMemberId]
  );

  const activeWallet = useMemo(
    () => getMemberWalletSummary(state, activeMember.id),
    [state, activeMember.id]
  );

  const activeLedger = useMemo(
    () => getMemberLedger(state, activeMember.id),
    [state, activeMember.id]
  );

  const memberBalances = useMemo(() => {
    const map = {};
    for (const m of state.members) {
      map[m.id] = getMemberBalance(state, m.id);
    }
    return map;
  }, [state]);

  const switchMember = useCallback(
    (memberId) => runTransition((prev) => ruleSwitchActiveMember(prev, memberId)),
    [runTransition]
  );

  const createOffer = useCallback(
    (input) => runTransition((prev, ts) => ruleCreateOffer(prev, prev.activeMemberId, input, ts)),
    [runTransition]
  );

  const withdrawSlot = useCallback(
    (slotId) => runTransition((prev) => ruleWithdrawOpenSlot(prev, prev.activeMemberId, slotId)),
    [runTransition]
  );

  const bookSlot = useCallback(
    (slotId) => runTransition((prev, ts) => ruleBookSlot(prev, slotId, prev.activeMemberId, ts)),
    [runTransition]
  );

  const cancelBooking = useCallback(
    (bookingId) =>
      runTransition((prev, ts) => ruleCancelBooking(prev, bookingId, prev.activeMemberId, ts)),
    [runTransition]
  );

  const completeBooking = useCallback(
    (bookingId) =>
      runTransition((prev, ts) => ruleCompleteBooking(prev, bookingId, prev.activeMemberId, ts)),
    [runTransition]
  );

  const rateBooking = useCallback(
    (bookingId, score) =>
      runTransition((prev, ts) => ruleRateBooking(prev, bookingId, prev.activeMemberId, score, ts)),
    [runTransition]
  );

  const resetDemo = useCallback(() => {
    const currentNow = Date.now();
    setNow(currentNow);
    const freshSeed = createSeedState(currentNow);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(freshSeed));
    } catch {
      // Ignore storage errors
    }
    setState(freshSeed);
    notify('info', 'Demo reset to fresh seed data (anchored to current time).');
  }, [notify]);

  const value = useMemo(
    () => ({
      state,
      now,
      activeMember,
      activeWallet,
      activeLedger,
      memberBalances,
      toast,
      dismissToast: () => setToast(null),
      switchMember,
      createOffer,
      withdrawSlot,
      bookSlot,
      cancelBooking,
      completeBooking,
      rateBooking,
      resetDemo,
    }),
    [
      state,
      now,
      activeMember,
      activeWallet,
      activeLedger,
      memberBalances,
      toast,
      switchMember,
      createOffer,
      withdrawSlot,
      bookSlot,
      cancelBooking,
      completeBooking,
      rateBooking,
      resetDemo,
    ]
  );

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
}

export function useSkillSwap() {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within a SkillSwapProvider');
  }
  return ctx;
}
