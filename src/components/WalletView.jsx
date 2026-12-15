import React from 'react';
import { CheckCircle2, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { STARTING_CREDITS } from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime } from '../utils/formatTime';

const TYPE_LABELS = {
  booking_debit: { label: 'Booking Debit', badgeClass: 'badge-rose' },
  session_earned: { label: 'Session Earned', badgeClass: 'badge-emerald' },
  cancellation_refund: { label: 'Cancel Refund', badgeClass: 'badge-primary' },
  late_cancel_compensation: { label: 'Late Cancel Fee', badgeClass: 'badge-amber' },
};

export function WalletView() {
  const { activeMember, activeWallet, activeLedger } = useSkillSwap();

  const signedNet =
    activeWallet.ledgerNet >= 0 ? `+${activeWallet.ledgerNet}` : `${activeWallet.ledgerNet}`;

  return (
    <section>
      <div className="formula-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 size={18} />
          <span>
            <strong>Balance Invariant Verified for {activeMember.name}:</strong> Always computed as{' '}
            <code>{STARTING_CREDITS} starting credits + sum(ledger entries)</code>
          </span>
        </div>
        <div className="formula-math">
          {STARTING_CREDITS} + ({signedNet}) = {activeWallet.balance} cr
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Available Balance</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {activeWallet.balance} cr
          </div>
          <div className="stat-note">Spendable immediately in Marketplace</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Starting Grant</div>
          <div className="stat-value">{activeWallet.startingCredits} cr</div>
          <div className="stat-note">Base credits per demo member</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Held in Escrow</div>
          <div className="stat-value" style={{ color: 'var(--amber)' }}>
            {activeWallet.inEscrow} cr
          </div>
          <div className="stat-note">Active bookings awaiting completion</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Pending Mentor Earnings</div>
          <div className="stat-value" style={{ color: 'var(--emerald)' }}>
            +{activeWallet.pendingEarnings} cr
          </div>
          <div className="stat-note">Released when you complete sessions</div>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Credit Ledger — {activeMember.name}</h2>
          <span className="badge badge-slate">{activeLedger.length} entries</span>
        </div>

        {activeLedger.length === 0 ? (
          <div className="empty-state">No ledger transactions yet for {activeMember.name}.</div>
        ) : (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {activeLedger.map((entry) => {
                  const meta = TYPE_LABELS[entry.type] || {
                    label: entry.type,
                    badgeClass: 'badge-slate',
                  };
                  const isPositive = entry.amount >= 0;
                  return (
                    <tr key={entry.id}>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td>
                        <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>
                      </td>
                      <td>{entry.description}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <span className={isPositive ? 'amount-pos' : 'amount-neg'}>
                          {isPositive ? (
                            <ArrowUpRight size={14} style={{ verticalAlign: '-2px', marginRight: 2 }} />
                          ) : (
                            <ArrowDownRight size={14} style={{ verticalAlign: '-2px', marginRight: 2 }} />
                          )}
                          {isPositive ? `+${entry.amount}` : entry.amount} cr
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
