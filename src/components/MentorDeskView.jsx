import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle, Clock, PlusCircle, Star, Trash2, X } from 'lucide-react';
import {
  ALLOWED_DURATIONS_MIN,
  BOOKING_STATUS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  canCompleteBooking,
  canCreateOffer,
  getEffectiveSlotStatus,
  getOfferAverageRating,
} from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime, formatRelativeTime, toLocalDateTimeInputValue } from '../utils/formatTime';

export function MentorDeskView() {
  const {
    state,
    now,
    activeMember,
    createOffer,
    withdrawSlot,
    completeBooking,
  } = useSkillSwap();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(SKILL_CATEGORIES[0]);
  const [level, setLevel] = useState(SKILL_LEVELS[0]);
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [creditCost, setCreditCost] = useState(2);
  const [slotInputs, setSlotInputs] = useState(() => [
    toLocalDateTimeInputValue(Date.now() + 2 * 60 * 60 * 1000),
  ]);
  const [formAttempted, setFormAttempted] = useState(false);

  const memberById = useMemo(() => {
    const map = {};
    for (const m of state.members) map[m.id] = m;
    return map;
  }, [state.members]);

  const offerById = useMemo(() => {
    const map = {};
    for (const o of state.offers) map[o.id] = o;
    return map;
  }, [state.offers]);

  const slotById = useMemo(() => {
    const map = {};
    for (const s of state.slots) map[s.id] = s;
    return map;
  }, [state.slots]);

  const offerPayload = useMemo(
    () => ({
      title,
      category,
      level,
      description,
      durationMinutes: Number(durationMinutes),
      creditCost: Number(creditCost),
      slotStarts: slotInputs.map((val) => (val ? new Date(val).getTime() : NaN)),
    }),
    [title, category, level, description, durationMinutes, creditCost, slotInputs]
  );

  const validation = useMemo(
    () => canCreateOffer(state, activeMember.id, offerPayload, now),
    [state, activeMember.id, offerPayload, now]
  );

  // Mentor bookings sorted by start time ascending
  const mentorBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.mentorId === activeMember.id)
      .map((booking) => ({
        booking,
        slot: slotById[booking.slotId],
        offer: offerById[booking.offerId],
        learner: memberById[booking.learnerId],
      }))
      .filter((x) => Boolean(x.slot) && Boolean(x.offer))
      .sort((a, b) => a.slot.startTime - b.slot.startTime);
  }, [state.bookings, slotById, offerById, activeMember.id, memberById]);

  const mentorOffers = useMemo(() => {
    return state.offers
      .filter((o) => o.mentorId === activeMember.id)
      .map((offer) => ({
        offer,
        slots: state.slots
          .filter((s) => s.offerId === offer.id)
          .slice()
          .sort((a, b) => a.startTime - b.startTime),
      }));
  }, [state.offers, state.slots, activeMember.id]);

  function addSlotField() {
    const lastMs = slotInputs.length
      ? new Date(slotInputs[slotInputs.length - 1]).getTime()
      : Date.now() + 2 * 60 * 60 * 1000;
    const baseMs = Number.isFinite(lastMs) ? lastMs : Date.now() + 2 * 60 * 60 * 1000;
    setSlotInputs((prev) => [
      ...prev,
      toLocalDateTimeInputValue(baseMs + 24 * 60 * 60 * 1000),
    ]);
  }

  function removeSlotField(index) {
    setSlotInputs((prev) => prev.filter((_, i) => i !== index));
  }

  function updateSlotField(index, value) {
    setSlotInputs((prev) => prev.map((v, i) => (i === index ? value : v)));
  }

  function handlePublish(e) {
    e.preventDefault();
    setFormAttempted(true);
    const res = createOffer(offerPayload);
    if (res && res.ok) {
      setTitle('');
      setDescription('');
      setFormAttempted(false);
      setSlotInputs([toLocalDateTimeInputValue(Date.now() + 3 * 60 * 60 * 1000)]);
    }
  }

  return (
    <section className="desk-grid">
      <div className="card">
        <div className="section-header" style={{ marginBottom: 12 }}>
          <h2 className="section-title">Create Skill Offer</h2>
          <span className="badge badge-primary">{activeMember.initials}</span>
        </div>

        <form className="form-stack" onSubmit={handlePublish}>
          <div>
            <label className="field-label" htmlFor="offer-title">
              Offer Title
            </label>
            <input
              id="offer-title"
              type="text"
              className="input"
              placeholder="e.g., React Performance & Memoization"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field-row">
            <div>
              <label className="field-label" htmlFor="offer-category">
                Category
              </label>
              <select
                id="offer-category"
                className="select-field"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="offer-level">
                Level
              </label>
              <select
                id="offer-level"
                className="select-field"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-row">
            <div>
              <label className="field-label" htmlFor="offer-duration">
                Duration (30 or 60 min)
              </label>
              <select
                id="offer-duration"
                className="select-field"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              >
                {ALLOWED_DURATIONS_MIN.map((mins) => (
                  <option key={mins} value={mins}>
                    {mins} mins
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="offer-cost">
                Credits ({MIN_CREDIT_COST}–{MAX_CREDIT_COST})
              </label>
              <select
                id="offer-cost"
                className="select-field"
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((cr) => (
                  <option key={cr} value={cr}>
                    {cr} Credit{cr > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="offer-desc">
              What learners will cover
            </label>
            <textarea
              id="offer-desc"
              rows={2}
              className="textarea"
              placeholder="Brief agenda or prerequisites..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="field-label" style={{ marginBottom: 0 }}>
                Open Slots (next 7 days, ≥1 required)
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addSlotField}>
                <PlusCircle size={13} />
                Add Slot
              </button>
            </div>

            {slotInputs.length === 0 ? (
              <div className="rule-hint" style={{ color: 'var(--rose)' }}>
                At least 1 open slot is required to publish an offer.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {slotInputs.map((val, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      aria-label={`Slot ${idx + 1} start time`}
                      type="datetime-local"
                      className="input"
                      value={val}
                      onChange={(e) => updateSlotField(idx, e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => removeSlotField(idx)}
                      aria-label={`Remove slot ${idx + 1}`}
                      title="Remove slot"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {!validation.ok && (formAttempted || title.trim().length > 0 || slotInputs.length === 0) && (
            <div className="rule-hint" style={{ color: 'var(--rose)' }}>
              {validation.reason}
            </div>
          )}

          <button type="submit" className="btn btn-primary">
            <PlusCircle size={16} />
            Publish Offer
          </button>
        </form>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Mentor Bookings (Sorted by Start Time)</h2>
            <span className="badge badge-amber">{mentorBookings.length} total</span>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              No bookings yet for {activeMember.name}.
            </div>
          ) : (
            <div className="session-list">
              {mentorBookings.map(({ booking, slot, offer, learner }) => {
                const completeCheck = canCompleteBooking(state, booking.id, activeMember.id, now);
                const statusBadgeClass =
                  booking.status === BOOKING_STATUS.COMPLETED
                    ? 'badge-emerald'
                    : booking.status === BOOKING_STATUS.CANCELLED
                      ? 'badge-rose'
                      : 'badge-primary';

                return (
                  <div key={booking.id} className="session-card">
                    <div className="session-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                        <span className="badge badge-slate" style={{ fontFamily: 'var(--font-mono)' }}>
                          {booking.id}
                        </span>
                        <span className={`badge ${statusBadgeClass}`}>{booking.status}</span>
                        <span className="badge badge-slate">Learner: {learner?.name}</span>
                        <span className="badge badge-emerald">{booking.creditCost} cr</span>
                      </div>
                      <h3 style={{ margin: '0 0 4px', fontSize: '0.98rem', fontWeight: 700 }}>
                        {offer.title}
                      </h3>
                      <div style={{ display: 'flex', gap: 12, fontSize: '0.8rem', color: 'var(--text-soft)', flexWrap: 'wrap' }}>
                        <span className="slot-meta-item">
                          <Calendar size={13} />
                          {formatDateTime(slot.startTime)} ({formatRelativeTime(slot.startTime, now)})
                        </span>
                        <span className="slot-meta-item">
                          <Clock size={13} />
                          {offer.durationMinutes} min
                        </span>
                      </div>
                    </div>

                    <div className="session-actions">
                      <button
                        type="button"
                        className="btn btn-emerald btn-sm"
                        disabled={!completeCheck.ok}
                        onClick={() => completeBooking(booking.id)}
                      >
                        <CheckCircle size={14} />
                        Mark Completed (+{booking.creditCost} cr)
                      </button>

                      {!completeCheck.ok && (
                        <span className="rule-hint">{completeCheck.reason}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Your Skill Offers &amp; Slots ({mentorOffers.length})</h2>
          </div>

          {mentorOffers.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              You haven&apos;t published any skill offers yet.
            </div>
          ) : (
            <div className="session-list">
              {mentorOffers.map(({ offer, slots }) => {
                const avg = getOfferAverageRating(offer);
                const openCount = slots.filter(
                  (s) => getEffectiveSlotStatus(s, now) === 'open'
                ).length;

                return (
                  <div key={offer.id} className="session-card" style={{ alignItems: 'stretch', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span className="badge badge-slate">{offer.category}</span>
                          <span className="badge badge-primary">{offer.level}</span>
                          <span className="badge badge-slate">{offer.durationMinutes} min</span>
                          <span className="badge badge-slate">{offer.creditCost} cr</span>
                          <span className={`badge ${openCount === 0 ? 'badge-rose' : 'badge-emerald'}`}>
                            {openCount === 0 ? 'Fully Booked' : `${openCount} open`}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{offer.title}</div>
                      </div>

                      <span className="rating-inline">
                        <Star size={12} fill="#f59e0b" color="#f59e0b" />
                        {offer.ratingCount > 0 ? `${avg.toFixed(1)} (${offer.ratingCount})` : 'No ratings yet'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {slots.map((slot) => {
                        const effStatus = getEffectiveSlotStatus(slot, now);
                        const badgeMap = {
                          open: 'badge-emerald',
                          booked: 'badge-primary',
                          completed: 'badge-slate',
                          cancelled: 'badge-rose',
                          expired: 'badge-amber',
                        };
                        return (
                          <div
                            key={slot.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              padding: '6px 10px',
                              borderRadius: '8px',
                              background: 'var(--surface-subtle)',
                              fontSize: '0.82rem',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span className={`badge ${badgeMap[effStatus] || 'badge-slate'}`}>
                                {effStatus.toUpperCase()}
                              </span>
                              <span>{formatDateTime(slot.startTime)}</span>
                            </div>

                            {slot.status === 'open' && (
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() => withdrawSlot(slot.id)}
                              >
                                <Trash2 size={13} />
                                Withdraw
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
