import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle, Clock, Star, XCircle } from 'lucide-react';
import {
  BOOKING_STATUS,
  canCompleteBooking,
  canRateBooking,
  getCancellationPreview,
} from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime, formatRelativeTime } from '../utils/formatTime';

export function MySessionsView() {
  const { state, now, activeMember, cancelBooking, completeBooking, rateBooking } = useSkillSwap();
  const [filter, setFilter] = useState('all');
  const [draftRatingByBooking, setDraftRatingByBooking] = useState({});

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

  const offerById = useMemo(() => {
    const map = {};
    for (const o of state.offers) map[o.id] = o;
    return map;
  }, [state.offers]);

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === activeMember.id || b.mentorId === activeMember.id)
      .map((booking) => ({
        booking,
        slot: slotById[booking.slotId],
        offer: offerById[booking.offerId],
        role: booking.mentorId === activeMember.id ? 'mentor' : 'learner',
      }))
      .filter((item) => Boolean(item.slot) && Boolean(item.offer))
      .filter((item) => {
        if (filter === 'Booked') return item.booking.status === BOOKING_STATUS.BOOKED;
        if (filter === 'Completed') return item.booking.status === BOOKING_STATUS.COMPLETED;
        if (filter === 'Cancelled') return item.booking.status === BOOKING_STATUS.CANCELLED;
        return true;
      })
      .sort((a, b) => {
        if (a.booking.status === BOOKING_STATUS.BOOKED && b.booking.status !== BOOKING_STATUS.BOOKED)
          return -1;
        if (b.booking.status === BOOKING_STATUS.BOOKED && a.booking.status !== BOOKING_STATUS.BOOKED)
          return 1;
        return a.slot.startTime - b.slot.startTime;
      });
  }, [state.bookings, activeMember.id, slotById, offerById, filter]);

  return (
    <section>
      <div className="section-header">
        <div>
          <h2 className="section-title">My Sessions — {activeMember.name}</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-soft)' }}>
            View booking IDs, statuses (Booked / Completed / Cancelled), cancellation refunds, and submit one rating (1–5) after Completed.
          </p>
        </div>

        <div className="pill-group">
          {[
            { id: 'all', label: 'All' },
            { id: BOOKING_STATUS.BOOKED, label: 'Booked' },
            { id: BOOKING_STATUS.COMPLETED, label: 'Completed' },
            { id: BOOKING_STATUS.CANCELLED, label: 'Cancelled' },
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
          {myBookings.map(({ booking, slot, offer, role }) => {
            const isMentor = role === 'mentor';
            const peer = isMentor ? memberById[booking.learnerId] : memberById[booking.mentorId];
            const cancelPreview = getCancellationPreview(state, booking.id, activeMember.id, now);
            const completeCheck = canCompleteBooking(state, booking.id, activeMember.id, now);
            const rateCheck = canRateBooking(state, booking.id, activeMember.id);
            const draftScore = draftRatingByBooking[booking.id] ?? 5;

            let statusBadge = <span className="badge badge-primary">Booked</span>;
            if (booking.status === BOOKING_STATUS.COMPLETED) {
              statusBadge = <span className="badge badge-emerald">Completed</span>;
            } else if (booking.status === BOOKING_STATUS.CANCELLED) {
              statusBadge = <span className="badge badge-rose">Cancelled</span>;
            }

            return (
              <div key={booking.id} className="session-card">
                <div className="session-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    <span
                      className="badge badge-slate"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {booking.id}
                    </span>
                    <span className={`badge ${isMentor ? 'badge-emerald' : 'badge-primary'}`}>
                      {isMentor ? 'Mentoring' : 'Learning'}
                    </span>
                    {statusBadge}
                    <span className="badge badge-slate">{booking.creditCost} cr</span>
                  </div>

                  <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700 }}>
                    {offer.title}
                  </h3>
                  <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Mentor: <strong>{memberById[booking.mentorId]?.name}</strong>
                    {isMentor && peer ? ` • Learner: ${peer.name}` : ''} • {offer.category} • {offer.level}
                  </p>

                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                    <span className="slot-meta-item">
                      <Calendar size={14} />
                      {formatDateTime(slot.startTime)} ({formatRelativeTime(slot.startTime, now)})
                    </span>
                    <span className="slot-meta-item">
                      <Clock size={14} />
                      {offer.durationMinutes} min
                    </span>
                  </div>
                </div>

                <div className="session-actions">
                  {booking.status === BOOKING_STATUS.BOOKED && (
                    <>
                      {isMentor && (
                        <button
                          type="button"
                          className="btn btn-emerald btn-sm"
                          disabled={!completeCheck.ok}
                          onClick={() => completeBooking(booking.id)}
                        >
                          <CheckCircle size={14} />
                          Mark Completed (+{booking.creditCost} cr)
                        </button>
                      )}

                      {cancelPreview.ok && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => cancelBooking(booking.id)}
                        >
                          <XCircle size={14} />
                          {cancelPreview.isFullRefund
                            ? `Cancel (100% refund: +${cancelPreview.refundAmount} cr)`
                            : `Cancel (<2h: +${cancelPreview.refundAmount} cr refund)`}
                        </button>
                      )}

                      {isMentor && !completeCheck.ok && (
                        <span className="rule-hint">{completeCheck.reason}</span>
                      )}
                    </>
                  )}

                  {booking.status === BOOKING_STATUS.COMPLETED && (
                    <>
                      {booking.rating !== null && booking.rating !== undefined ? (
                        <span className="badge badge-amber" style={{ fontSize: '0.8rem' }}>
                          <Star size={13} fill="#d97706" color="#d97706" />
                          Rated {booking.rating}/5
                        </span>
                      ) : rateCheck.ok ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <select
                            aria-label={`Rate booking ${booking.id}`}
                            className="select-field"
                            style={{ width: 'auto', padding: '5px 8px', fontSize: '0.82rem' }}
                            value={draftScore}
                            onChange={(e) =>
                              setDraftRatingByBooking((prev) => ({
                                ...prev,
                                [booking.id]: Number(e.target.value),
                              }))
                            }
                          >
                            {[5, 4, 3, 2, 1].map((s) => (
                              <option key={s} value={s}>
                                {s} Star{s > 1 ? 's' : ''}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => rateBooking(booking.id, draftScore)}
                          >
                            <Star size={13} />
                            Submit Rating
                          </button>
                        </div>
                      ) : (
                        <span className="rule-hint" style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                          Completed on {formatDateTime(booking.completedAt)}
                        </span>
                      )}
                    </>
                  )}

                  {booking.status === BOOKING_STATUS.CANCELLED && (
                    <span className="rule-hint">
                      Cancelled on {formatDateTime(booking.cancelledAt)}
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
