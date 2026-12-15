import React from 'react';
import {
  Briefcase,
  CalendarCheck,
  Coins,
  RotateCcw,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react';
import { ROLL_NUMBER } from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';

const TABS = [
  { id: 'marketplace', label: 'Marketplace', icon: Store },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: Briefcase },
];

export function TopBar({ activeTab, onSelectTab, tabCounts }) {
  const {
    state,
    activeMember,
    activeWallet,
    memberBalances,
    switchMember,
    resetDemo,
  } = useSkillSwap();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-row">
          <div className="brand-group">
            <div className="brand-logo" aria-hidden="true">
              <Sparkles size={20} />
            </div>
            <div>
              <h1 className="brand-title">SkillSwap</h1>
              <p className="brand-sub">Peer-to-Peer Skill Exchange • LocalStorage Demo</p>
            </div>
            <span className="roll-badge" data-testid="roll-number-badge">
              Roll No: <code>{ROLL_NUMBER}</code>
            </span>
          </div>

          <div className="controls-group">
            <div className="member-switcher">
              <span
                className="avatar-dot"
                style={{ backgroundColor: activeMember.accent }}
                aria-hidden="true"
              >
                {activeMember.initials}
              </span>
              <select
                aria-label="Switch demo member"
                className="member-select"
                value={activeMember.id}
                onChange={(e) => switchMember(e.target.value)}
              >
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({memberBalances[member.id]} cr)
                  </option>
                ))}
              </select>
              <span className="credit-chip" title="Current computed wallet balance">
                <Coins size={12} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                {activeWallet.balance} cr
              </span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={resetDemo}
              title="Clear localStorage and restore fresh seed data"
            >
              <RotateCcw size={14} />
              Reset Demo
            </button>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const count = tabCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                className={`nav-tab ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTab(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
                {typeof count === 'number' && <span className="tab-count">{count}</span>}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
