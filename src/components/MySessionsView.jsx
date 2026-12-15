import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle, Clock, XCircle } from 'lucide-react';
import {
  canCompleteBooking,
  getCancellationPreview,
} from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime, formatRelativeTime } from '../utils/formatTime';

export function MySessionsView() {
  const { state, now, activeMember, cancelBooking, completeBooking } = useSkillSwap();
  const [filter, setFilter] = useState('all');

  const memberById = useMemo(() => {
    const map = {};
    for (const m of state.members) map[m.id] = m;
    return map;
  }, [state.members]);

  const slotById = useMemo(() => {
    const map = {};
    for (const s of state.slots) map[s.id] = s;
    return map;
  }, [state.slots]);

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === activeMember.id || b.mentorId === activeMember.id)
      .map((booking) => ({
        booking,
        slot: slotById[booking.slotId],
        role: booking.mentorId === activeMember.id ? 'mentor' : 'learner',
      }))
      .filter((item) => Boolean(item.slot))
      .filter((item) => {
        if (filter === 'active') return item.booking.status === 'confirmed';
        if (filter === 'completed') return item.booking.status === 'completed';
        if (filter === 'cancelled') return item.booking.status.startsWith('cancelled');
        return true;
      })
      .sort((a, b) => {
        // Confirmed first, then newest startTime
        if (a.booking.status === 'confirmed' && b.booking.status !== 'confirmed') return -1;
        if (b.booking.status === 'confirmed' && a.booking.status !== 'confirmed') return 1;
        return b.slot.startTime - a.slot.startTime;
      });
  }, [state.bookings, activeMember.id, slotById, filter]);

  return (
    <section>
      <div className="section-header">
        <div>
          <h2 className="section-title">My Sessions — {activeMember.name}</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-soft)' }}>
            Manage sessions where you are booked as a learner or mentoring another member.
          </p>
        </div>

        <div className="pill-group">
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Upcoming & Active' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill ${filter === opt.id ? 'active' : ''}`}
              onClick={() => setFilter(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {myBookings.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: '0 0 6px', fontWeight: 700, color: 'var(--text)' }}>
            No sessions in this view
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            Book a skill session in Marketplace or switch demo members to inspect other timelines.
          </p>
        </div>
      ) : (
        <div className="session-list">
          {myBookings.map(({ booking, slot, role }) => {
            const isMentor = role === 'mentor';
            const peer = isMentor ? memberById[booking.learnerId] : memberById[booking.mentorId];
            const cancelPreview = getCancellationPreview(state, booking.id, activeMember.id, now);
            const completeCheck = canCompleteBooking(state, booking.id, activeMember.id, now);
            const hasStarted = now >= slot.startTime;

            let statusBadge = <span className="badge badge-primary">Confirmed</span>;
            if (booking.status === 'confirmed' && hasStarted) {
              statusBadge = <span className="badge badge-amber">In Progress / Ready to Complete</span>;
            } else if (booking.status === 'completed') {
              statusBadge = <span className="badge badge-emerald">Completed</span>;
            } else if (booking.status.startsWith('cancelled')) {
              statusBadge = (
                <span className="badge badge-rose">
                  {booking.status === 'cancelled_by_mentor' ? 'Cancelled by Mentor' : 'Cancelled by Learner'}
                </span>
              );
            }

            return (
              <div key={booking.id} className="session-card">
                <div className="session-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    <span className={`badge ${isMentor ? 'badge-emerald' : 'badge-primary'}`}>
                      {isMentor ? 'Mentoring' : 'Learning'}
                    </span>
                    {statusBadge}
                    <span className="badge badge-slate">{booking.creditCost} cr</span>
                  </div>

                  <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700 }}>
                    {slot.title}
                  </h3>
                  <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {isMentor ? 'Learner: ' : 'Mentor: '}
                    <strong>{peer?.name}</strong> • {slot.category}
                  </p>

                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                    <span className="slot-meta-item">
                      <Calendar size={14} />
                      {formatDateTime(slot.startTime)} ({formatRelativeTime(slot.startTime, now)})
                    </span>
                    <span className="slot-meta-item">
                      <Clock size={14} />
                      {slot.durationMinutes} min
                    </span>
                  </div>
                </div>

                <div className="session-actions">
                  {booking.status === 'confirmed' && (
                    <>
                      {isMentor && (
                        <button
                          type="button"
                          className="btn btn-emerald btn-sm"
                          disabled={!completeCheck.ok}
                          onClick={() => completeBooking(booking.id)}
                        >
                          <CheckCircle size={14} />
                          Complete Session (+{booking.creditCost} cr)
                        </button>
                      )}

                      {cancelPreview.ok && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => cancelBooking(booking.id)}
                        >
                          <XCircle size={14} />
                          {isMentor
                            ? `Cancel as Mentor (100% refund)`
                            : cancelPreview.policy === 'free_cancel'
                              ? `Free Cancel (+${cancelPreview.refundAmount} cr)`
                              : `Late Cancel (+${cancelPreview.refundAmount} cr, ${cancelPreview.mentorCompensation} cr fee)`}
                        </button>
                      )}

                      {!cancelPreview.ok && (
                        <span className="rule-hint">
                          {isMentor ? completeCheck.reason || 'Ready to complete above.' : 'Session started — awaiting mentor completion.'}
                        </span>
                      )}

                      {isMentor && !completeCheck.ok && (
                        <span className="rule-hint">{completeCheck.reason}</span>
                      )}
                    </>
                  )}

                  {booking.status === 'completed' && (
                    <span className="rule-hint" style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                      {isMentor
                        ? `+${booking.creditCost} cr earned on ${formatDateTime(booking.completedAt)}`
                        : `Completed on ${formatDateTime(booking.completedAt)}`}
                    </span>
                  )}

                  {booking.status.startsWith('cancelled') && (
                    <span className="rule-hint">
                      Policy: {booking.cancellationPolicy?.replace(/_/g, ' ') || 'cancelled'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
