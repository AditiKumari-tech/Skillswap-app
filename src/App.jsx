import React, { useMemo, useState } from 'react';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { MySessionsView } from './components/MySessionsView';
import { TopBar } from './components/TopBar';
import { WalletView } from './components/WalletView';
import { ROLL_NUMBER, STARTING_CREDITS, getEffectiveSlotStatus } from './store/skillSwapRules';
import { SkillSwapProvider, useSkillSwap } from './store/SkillSwapContext';
import { formatDateTime } from './utils/formatTime';

function SkillSwapShell() {
  const {
    state,
    now,
    activeMember,
    activeWallet,
    toast,
    dismissToast,
  } = useSkillSwap();

  const [activeTab, setActiveTab] = useState('marketplace');

  const tabCounts = useMemo(() => {
    const openMarketplace = state.slots.filter(
      (s) => getEffectiveSlotStatus(s, now) === 'open'
    ).length;

    const myConfirmedBookings = state.bookings.filter(
      (b) =>
        b.status === 'confirmed' &&
        (b.learnerId === activeMember.id || b.mentorId === activeMember.id)
    ).length;

    const mentorConfirmed = state.bookings.filter(
      (b) => b.status === 'confirmed' && b.mentorId === activeMember.id
    ).length;

    return {
      marketplace: openMarketplace,
      wallet: activeWallet.balance,
      sessions: myConfirmedBookings,
      mentor: mentorConfirmed,
    };
  }, [state.slots, state.bookings, activeMember.id, activeWallet.balance, now]);

  return (
    <div className="app-shell">
      <TopBar activeTab={activeTab} onSelectTab={setActiveTab} tabCounts={tabCounts} />

      <main className="main-content">
        <div className="hero-banner">
          <div>
            <h2 className="hero-title">
              Welcome, {activeMember.name} — {activeMember.headline}
            </h2>
            <p className="hero-desc">
              Swap 1-on-1 skills using peer time credits. Every member starts with{' '}
              <strong>{STARTING_CREDITS} credits</strong>; balances are computed live from the
              ledger, free cancellation applies ≥2 hours before start, and mentor credits release
              upon completion.
            </p>
          </div>

          <div className="hero-meta">
            <div className="hero-roll">Roll Number: {ROLL_NUMBER}</div>
            <div className="hero-time">Live Time: {formatDateTime(now)}</div>
          </div>
        </div>

        {activeTab === 'marketplace' && <MarketplaceView />}
        {activeTab === 'wallet' && <WalletView />}
        {activeTab === 'sessions' && <MySessionsView />}
        {activeTab === 'mentor' && <MentorDeskView />}
      </main>

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">
          <span>{toast.text}</span>
          <button
            type="button"
            className="toast-close"
            onClick={dismissToast}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <SkillSwapProvider>
      <SkillSwapShell />
    </SkillSwapProvider>
  );
}
