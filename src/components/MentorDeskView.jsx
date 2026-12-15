import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle, Clock, PlusCircle, Trash2, XCircle } from 'lucide-react';
import {
  ALLOWED_DURATIONS_MIN,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  canCompleteBooking,
  canCreateSlot,
  getCancellationPreview,
  getEffectiveSlotStatus,
} from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime, formatRelativeTime, toLocalDateTimeInputValue } from '../utils/formatTime';

export function MentorDeskView() {
  const {
    state,
    now,
    activeMember,
    createSlot,
    withdrawSlot,
    cancelBooking,
    completeBooking,
  } = useSkillSwap();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(SKILL_CATEGORIES[0]);
  const [level, setLevel] = useState(SKILL_LEVELS[0]);
  const [description, setDescription] = useState('');
  const [startInput, setStartInput] = useState(() =>
    toLocalDateTimeInputValue(Date.now() + 2 * 60 * 60 * 1000)
  );
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [creditCost, setCreditCost] = useState(2);

  const memberById = useMemo(() => {
    const map = {};
    for (const m of state.members) map[m.id] = m;
    return map;
  }, [state.members]);

  const slotInput = useMemo(
    () => ({
      title,
      category,
      level,
      description,
      startTime: startInput ? new Date(startInput).getTime() : NaN,
      durationMinutes: Number(durationMinutes),
      creditCost: Number(creditCost),
    }),
    [title, category, level, description, startInput, durationMinutes, creditCost]
  );

  const validation = useMemo(
    () => canCreateSlot(state, activeMember.id, slotInput, now),
    [state, activeMember.id, slotInput, now]
  );

  const mentorBookedSessions = useMemo(() => {
    return state.bookings
      .filter((b) => b.mentorId === activeMember.id && b.status === 'confirmed')
      .map((booking) => ({
        booking,
        slot: state.slots.find((s) => s.id === booking.slotId),
        learner: memberById[booking.learnerId],
      }))
      .filter((x) => Boolean(x.slot))
      .sort((a, b) => a.slot.startTime - b.slot.startTime);
  }, [state.bookings, state.slots, activeMember.id, memberById]);

  const mentorSlots = useMemo(() => {
    return state.slots
      .filter((s) => s.mentorId === activeMember.id)
      .slice()
      .sort((a, b) => b.startTime - a.startTime);
  }, [state.slots, activeMember.id]);

  function handlePublish(e) {
    e.preventDefault();
    const res = createSlot(slotInput);
    if (res && res.ok) {
      setTitle('');
      setDescription('');
      setStartInput(toLocalDateTimeInputValue(Date.now() + 3 * 60 * 60 * 1000));
    }
  }

  return (
    <section className="desk-grid">
      <div className="card">
        <div className="section-header" style={{ marginBottom: 12 }}>
          <h2 className="section-title">Publish Mentoring Slot</h2>
          <span className="badge badge-primary">{activeMember.initials}</span>
        </div>

        <form className="form-stack" onSubmit={handlePublish}>
          <div>
            <label className="field-label" htmlFor="slot-title">
              Session Title
            </label>
            <input
              id="slot-title"
              type="text"
              className="input"
              placeholder="e.g., React Performance & Memoization"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field-row">
            <div>
              <label className="field-label" htmlFor="slot-category">
                Category
              </label>
              <select
                id="slot-category"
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
              <label className="field-label" htmlFor="slot-level">
                Level
              </label>
              <select
                id="slot-level"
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

          <div>
            <label className="field-label" htmlFor="slot-start">
              Start Date & Time
            </label>
            <input
              id="slot-start"
              type="datetime-local"
              className="input"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
          </div>

          <div className="field-row">
            <div>
              <label className="field-label" htmlFor="slot-duration">
                Duration
              </label>
              <select
                id="slot-duration"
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
              <label className="field-label" htmlFor="slot-cost">
                Credits ({MIN_CREDIT_COST}–{MAX_CREDIT_COST})
              </label>
              <select
                id="slot-cost"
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
            <label className="field-label" htmlFor="slot-desc">
              What learners will cover
            </label>
            <textarea
              id="slot-desc"
              rows={3}
              className="textarea"
              placeholder="Brief agenda or prerequisites..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {!validation.ok && title.trim().length > 0 && (
            <div className="rule-hint" style={{ color: 'var(--rose)' }}>
              {validation.reason}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={!validation.ok}>
            <PlusCircle size={16} />
            Publish Slot
          </button>
        </form>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Booked Sessions to Deliver</h2>
            <span className="badge badge-amber">{mentorBookedSessions.length} active</span>
          </div>

          {mentorBookedSessions.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              No upcoming or in-progress learner bookings for {activeMember.name}.
            </div>
          ) : (
            <div className="session-list">
              {mentorBookedSessions.map(({ booking, slot, learner }) => {
                const completeCheck = canCompleteBooking(state, booking.id, activeMember.id, now);
                const cancelPreview = getCancellationPreview(state, booking.id, activeMember.id, now);

                return (
                  <div key={booking.id} className="session-card">
                    <div className="session-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <span className="badge badge-primary">Booked by {learner?.name}</span>
                        <span className="badge badge-emerald">+{booking.creditCost} cr on completion</span>
                      </div>
                      <h3 style={{ margin: '0 0 4px', fontSize: '0.98rem', fontWeight: 700 }}>
                        {slot.title}
                      </h3>
                      <div style={{ display: 'flex', gap: 12, fontSize: '0.8rem', color: 'var(--text-soft)', flexWrap: 'wrap' }}>
                        <span className="slot-meta-item">
                          <Calendar size={13} />
                          {formatDateTime(slot.startTime)} ({formatRelativeTime(slot.startTime, now)})
                        </span>
                        <span className="slot-meta-item">
                          <Clock size={13} />
                          {slot.durationMinutes} min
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
                        Complete & Release +{booking.creditCost} cr
                      </button>

                      {cancelPreview.ok && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => cancelBooking(booking.id)}
                        >
                          <XCircle size={14} />
                          Cancel Slot (Refund Learner)
                        </button>
                      )}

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
            <h2 className="section-title">All Slots Published by {activeMember.name}</h2>
            <span className="badge badge-slate">{mentorSlots.length} total</span>
          </div>

          {mentorSlots.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              You haven&apos;t published any slots yet.
            </div>
          ) : (
            <div className="session-list">
              {mentorSlots.map((slot) => {
                const effStatus = getEffectiveSlotStatus(slot, now);
                const badgeMap = {
                  open: 'badge-emerald',
                  booked: 'badge-primary',
                  completed: 'badge-slate',
                  cancelled: 'badge-rose',
                  expired: 'badge-amber',
                };
                return (
                  <div key={slot.id} className="session-card">
                    <div className="session-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span className={`badge ${badgeMap[effStatus] || 'badge-slate'}`}>
                          {effStatus.toUpperCase()}
                        </span>
                        <span className="badge badge-slate">{slot.category}</span>
                        {slot.level && <span className="badge badge-primary">{slot.level}</span>}
                        <span className="badge badge-slate">{slot.creditCost} cr</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>
                        {slot.title}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                        {formatDateTime(slot.startTime)} • {slot.durationMinutes} min
                      </div>
                    </div>

                    {slot.status === 'open' && (
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => withdrawSlot(slot.id)}
                      >
                        <Trash2 size={14} />
                        Withdraw
                      </button>
                    )}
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
