import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Search,
  ShieldCheck,
  Star,
  UserCheck,
} from 'lucide-react';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  canBookSlot,
  getOfferAverageRating,
  getOfferOpenSlots,
} from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime, formatRelativeTime } from '../utils/formatTime';

const SORT_OPTIONS = [
  { id: 'cost_asc', label: 'Sort: Credit Cost (Low → High)' },
  { id: 'cost_desc', label: 'Sort: Credit Cost (High → Low)' },
  { id: 'rating_desc', label: 'Sort: Rating (High → Low)' },
  { id: 'rating_asc', label: 'Sort: Rating (Low → High)' },
  { id: 'soonest', label: 'Sort: Soonest Available Slot' },
];

const LEVEL_BADGE_CLASS = {
  Beginner: 'badge-emerald',
  Intermediate: 'badge-primary',
  Advanced: 'badge-amber',
};

export function MarketplaceView() {
  const { state, now, activeMember, bookSlot } = useSkillSwap();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sortBy, setSortBy] = useState('rating_desc');
  const [selectedSlotByOffer, setSelectedSlotByOffer] = useState({});
  const [lastConfirmation, setLastConfirmation] = useState(null);

  const memberById = useMemo(() => {
    const map = {};
    for (const m of state.members) {
      map[m.id] = m;
    }
    return map;
  }, [state.members]);

  const enrichedOffers = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = state.offers
      .map((offer) => {
        const mentor = memberById[offer.mentorId];
        const openSlots = getOfferOpenSlots(state, offer.id, now);
        const avgRating = getOfferAverageRating(offer);
        const earliestStart = openSlots.length > 0 ? openSlots[0].startTime : Number.MAX_SAFE_INTEGER;
        return {
          offer,
          mentor,
          openSlots,
          avgRating,
          earliestStart,
        };
      })
      .filter(({ offer }) => category === 'All' || offer.category === category)
      .filter(({ offer }) => level === 'All' || offer.level === level)
      .filter(({ offer, mentor }) => {
        if (!q) return true;
        return (
          offer.title.toLowerCase().includes(q) ||
          offer.description.toLowerCase().includes(q) ||
          offer.category.toLowerCase().includes(q) ||
          offer.level.toLowerCase().includes(q) ||
          (mentor && mentor.name.toLowerCase().includes(q))
        );
      });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'cost_asc':
          return a.offer.creditCost - b.offer.creditCost || b.avgRating - a.avgRating;
        case 'cost_desc':
          return b.offer.creditCost - a.offer.creditCost || b.avgRating - a.avgRating;
        case 'rating_asc':
          return a.avgRating - b.avgRating || a.offer.creditCost - b.offer.creditCost;
        case 'soonest':
          return a.earliestStart - b.earliestStart;
        case 'rating_desc':
        default:
          return b.avgRating - a.avgRating || a.offer.creditCost - b.offer.creditCost;
      }
    });

    return list;
  }, [state, now, category, level, search, sortBy, memberById]);

  const hasActiveFilters =
    search.trim() !== '' || category !== 'All' || level !== 'All' || sortBy !== 'rating_desc';

  function resetFilters() {
    setSearch('');
    setCategory('All');
    setLevel('All');
    setSortBy('rating_desc');
  }

  function handleBook(slotId, offerTitle, creditCost) {
    const res = bookSlot(slotId);
    if (res && res.ok) {
      setLastConfirmation({
        bookingId: res.bookingId,
        offerTitle,
        creditCost,
      });
    }
  }

  return (
    <section>
      {lastConfirmation && (
        <div className="formula-banner" role="status" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={18} />
            <span>
              <strong>Booking Confirmed!</strong> ID:{' '}
              <code>{lastConfirmation.bookingId}</code> — &ldquo;{lastConfirmation.offerTitle}&rdquo; (
              -{lastConfirmation.creditCost} cr deducted immediately).
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setLastConfirmation(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="marketplace-controls card" style={{ marginBottom: 18 }}>
        <div className="toolbar" style={{ marginBottom: 12 }}>
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search skill offers"
              className="input search-input"
              placeholder="Search skills, mentors, levels, or topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="sort-control">
            <ArrowUpDown size={15} style={{ color: 'var(--text-soft)', flexShrink: 0 }} />
            <select
              aria-label="Sort skill offers"
              className="select-field"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="filter-rows">
          <div className="filter-group">
            <span className="filter-label">Category:</span>
            <div className="pill-group" role="group" aria-label="Filter by category">
              {['All', ...SKILL_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`pill ${category === cat ? 'active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">Level:</span>
            <div className="pill-group" role="group" aria-label="Filter by level">
              {['All', ...SKILL_LEVELS].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`pill ${level === lvl ? 'active' : ''}`}
                  onClick={() => setLevel(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-summary">
          <span>
            Showing <strong>{enrichedOffers.length}</strong> of {state.offers.length} skill offers
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {enrichedOffers.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: '0 0 6px', fontWeight: 700, color: 'var(--text)' }}>
            No matching skill offers
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            Try adjusting search, category, or level filters.
          </p>
        </div>
      ) : (
        <div className="slots-grid">
          {enrichedOffers.map(({ offer, mentor, openSlots, avgRating }) => {
            const isOwn = offer.mentorId === activeMember.id;
            const isFullyBooked = openSlots.length === 0;
            const chosenSlotId =
              selectedSlotByOffer[offer.id] &&
              openSlots.some((s) => s.id === selectedSlotByOffer[offer.id])
                ? selectedSlotByOffer[offer.id]
                : openSlots[0]?.id || '';
            const chosenSlot = openSlots.find((s) => s.id === chosenSlotId) || null;
            const eligibility = chosenSlot
              ? canBookSlot(state, chosenSlot.id, activeMember.id, now)
              : { ok: false, reason: 'No open slots available.' };

            return (
              <article key={offer.id} className="slot-card">
                <div>
                  <div className="slot-header" style={{ marginBottom: 12 }}>
                    <div className="mentor-row">
                      <span
                        className="avatar-dot"
                        style={{ backgroundColor: mentor?.accent || '#4f46e5' }}
                      >
                        {mentor?.initials || 'M'}
                      </span>
                      <div>
                        <div className="mentor-name">
                          {mentor?.name || 'Mentor'}
                          <span className="rating-inline" title="Average offer rating">
                            <Star size={12} fill="#f59e0b" color="#f59e0b" />
                            {offer.ratingCount > 0 ? avgRating.toFixed(1) : 'New'}
                            {offer.ratingCount > 0 && (
                              <span style={{ fontWeight: 500, opacity: 0.75 }}>
                                ({offer.ratingCount})
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="mentor-headline">{mentor?.headline}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <span className="badge badge-slate">{offer.category}</span>
                      <span className={`badge ${LEVEL_BADGE_CLASS[offer.level] || 'badge-slate'}`}>
                        {offer.level}
                      </span>
                      {isFullyBooked ? (
                        <span className="badge badge-rose">Fully Booked</span>
                      ) : isOwn ? (
                        <span className="badge badge-amber">Your Offer</span>
                      ) : (
                        <span className="badge badge-emerald">
                          {openSlots.length} Open Slot{openSlots.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="slot-title">{offer.title}</h3>
                  <p className="slot-desc">{offer.description}</p>
                </div>

                <div>
                  <div className="slot-meta" style={{ marginBottom: 10 }}>
                    <span className="slot-meta-item">
                      <Clock size={14} />
                      {offer.durationMinutes} min
                    </span>
                    <span className="slot-meta-item">
                      <Coins size={14} />
                      {offer.creditCost} Credit{offer.creditCost > 1 ? 's' : ''}
                    </span>
                  </div>

                  {!isFullyBooked ? (
                    <div style={{ marginBottom: 10 }}>
                      <label
                        className="field-label"
                        htmlFor={`slot-pick-${offer.id}`}
                        style={{ marginBottom: 4 }}
                      >
                        Choose an open slot (next 7 days, 1 learner/slot)
                      </label>
                      <select
                        id={`slot-pick-${offer.id}`}
                        className="select-field"
                        value={chosenSlotId}
                        onChange={(e) =>
                          setSelectedSlotByOffer((prev) => ({
                            ...prev,
                            [offer.id]: e.target.value,
                          }))
                        }
                      >
                        {openSlots.map((slot) => (
                          <option key={slot.id} value={slot.id}>
                            {formatDateTime(slot.startTime)} ({formatRelativeTime(slot.startTime, now)})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div
                      className="slot-meta"
                      style={{
                        marginBottom: 10,
                        justifyContent: 'center',
                        background: 'var(--rose-soft)',
                        color: 'var(--rose)',
                        fontWeight: 600,
                      }}
                    >
                      <Calendar size={14} />
                      Fully Booked — 0 open slots remaining
                    </div>
                  )}

                  <div className="slot-footer">
                    <span className="badge badge-primary" style={{ fontSize: '0.82rem', padding: '5px 10px' }}>
                      <Coins size={13} />
                      {offer.creditCost} Credit{offer.creditCost > 1 ? 's' : ''}
                    </span>

                    {isOwn ? (
                      <span className="badge badge-slate">
                        <UserCheck size={13} />
                        Own offer (no self-booking)
                      </span>
                    ) : isFullyBooked ? (
                      <button type="button" className="btn btn-secondary btn-sm" disabled>
                        Fully Booked
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleBook(chosenSlot.id, offer.title, offer.creditCost)}
                      >
                        Book Slot
                      </button>
                    )}
                  </div>

                  {!isOwn && !isFullyBooked && !eligibility.ok && (
                    <div className="rule-hint" style={{ color: 'var(--rose)' }}>
                      {eligibility.reason}
                    </div>
                  )}
                  {!isOwn && !isFullyBooked && eligibility.ok && (
                    <div className="rule-hint">
                      <ShieldCheck size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                      ≥2h cancel = 100% refund • &lt;2h cancel = {Math.floor(offer.creditCost * 0.5)} cr refund
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
