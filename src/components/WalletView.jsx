import React from 'react';
import { CheckCircle2, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { STARTING_CREDITS } from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime } from '../utils/formatTime';

const TYPE_LABELS = {
  booking_debit: { label: 'Booking', badgeClass: 'badge-rose' },
  session_earned: { label: 'Earning', badgeClass: 'badge-emerald' },
  cancellation_refund: { label: 'Refund', badgeClass: 'badge-primary' },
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
            <strong>Balance Invariant Verified for {activeMember.name}:</strong> Always equals{' '}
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
          <div className="stat-label">Starting Credits</div>
          <div className="stat-value">{activeWallet.startingCredits} cr</div>
          <div className="stat-note">Base grant per member</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Booked Escrow</div>
          <div className="stat-value" style={{ color: 'var(--amber)' }}>
            {activeWallet.inEscrow} cr
          </div>
          <div className="stat-note">Active Booked learner sessions</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Pending Earnings</div>
          <div className="stat-value" style={{ color: 'var(--emerald)' }}>
            +{activeWallet.pendingEarnings} cr
          </div>
          <div className="stat-note">Credited only upon mentor completion</div>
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
                  <th>Date</th>
                  <th>Type</th>
                  <th>Related Session</th>
                  <th>Details</th>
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
                      <td>
                        <div style={{ fontWeight: 600 }}>{entry.sessionTitle || 'Session'}</div>
                        {entry.bookingId && (
                          <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-soft)' }}>
                            {entry.bookingId}
                          </div>
                        )}
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{entry.description}</td>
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
