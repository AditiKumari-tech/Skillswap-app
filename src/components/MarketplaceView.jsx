import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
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
  getEffectiveSlotStatus,
} from '../store/skillSwapRules';
import { useSkillSwap } from '../store/SkillSwapContext';
import { formatDateTime, formatRelativeTime } from '../utils/formatTime';

const SORT_OPTIONS = [
  { id: 'soonest', label: 'Sort: Soonest Start' },
  { id: 'cost_asc', label: 'Sort: Credit Cost (Low → High)' },
  { id: 'cost_desc', label: 'Sort: Credit Cost (High → Low)' },
  { id: 'rating_desc', label: 'Sort: Rating (High → Low)' },
  { id: 'rating_asc', label: 'Sort: Rating (Low → High)' },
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
  const [sortBy, setSortBy] = useState('soonest');
  const [showExpired, setShowExpired] = useState(false);

  const memberById = useMemo(() => {
    const map = {};
    for (const m of state.members) {
      map[m.id] = m;
    }
    return map;
  }, [state.members]);

  const visibleSlots = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = state.slots
      .filter((slot) => {
        const effStatus = getEffectiveSlotStatus(slot, now);
        if (effStatus === 'open') return true;
        if (showExpired && effStatus === 'expired') return true;
        return false;
      })
      .filter((slot) => category === 'All' || slot.category === category)
      .filter((slot) => level === 'All' || slot.level === level)
      .filter((slot) => {
        if (!q) return true;
        const mentor = memberById[slot.mentorId];
        return (
          slot.title.toLowerCase().includes(q) ||
          slot.description.toLowerCase().includes(q) ||
          slot.category.toLowerCase().includes(q) ||
          (slot.level && slot.level.toLowerCase().includes(q)) ||
          (mentor && mentor.name.toLowerCase().includes(q))
        );
      })
      .slice();

    filtered.sort((a, b) => {
      const ratingA = a.rating ?? memberById[a.mentorId]?.rating ?? 0;
      const ratingB = b.rating ?? memberById[b.mentorId]?.rating ?? 0;

      switch (sortBy) {
        case 'cost_asc':
          return a.creditCost - b.creditCost || a.startTime - b.startTime;
        case 'cost_desc':
          return b.creditCost - a.creditCost || a.startTime - b.startTime;
        case 'rating_desc':
          return ratingB - ratingA || a.creditCost - b.creditCost;
        case 'rating_asc':
          return ratingA - ratingB || a.creditCost - b.creditCost;
        case 'soonest':
        default:
          return a.startTime - b.startTime;
      }
    });

    return filtered;
  }, [state.slots, now, showExpired, category, level, search, sortBy, memberById]);

  const hasActiveFilters =
    search.trim() !== '' || category !== 'All' || level !== 'All' || sortBy !== 'soonest' || showExpired;

  function resetFilters() {
    setSearch('');
    setCategory('All');
    setLevel('All');
    setSortBy('soonest');
    setShowExpired(false);
  }

  return (
    <section>
      <div className="marketplace-controls card" style={{ marginBottom: 18 }}>
        <div className="toolbar" style={{ marginBottom: 12 }}>
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search marketplace slots"
              className="input search-input"
              placeholder="Search skills, mentors, or topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="sort-control">
            <ArrowUpDown size={15} style={{ color: 'var(--text-soft)', flexShrink: 0 }} />
            <select
              aria-label="Sort marketplace slots"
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

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={showExpired}
              onChange={(e) => setShowExpired(e.target.checked)}
            />
            Show expired slots
          </label>
        </div>

        <div className="filter-rows">
          <div className="filter-group">
            <span className="filter-label">Category:</span>
            <div className="pill-group">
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
            Showing <strong>{visibleSlots.length}</strong> session{visibleSlots.length === 1 ? '' : 's'}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {visibleSlots.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: '0 0 6px', fontWeight: 700, color: 'var(--text)' }}>
            No matching open slots right now
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            Try clearing your filters or publish a new session from the Mentor Desk.
          </p>
        </div>
      ) : (
        <div className="slots-grid">
          {visibleSlots.map((slot) => {
            const mentor = memberById[slot.mentorId];
            const effStatus = getEffectiveSlotStatus(slot, now);
            const isOwn = slot.mentorId === activeMember.id;
            const eligibility = canBookSlot(state, slot.id, activeMember.id, now);
            const rating = slot.rating ?? mentor?.rating ?? 4.8;

            return (
              <article key={slot.id} className="slot-card">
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
                          {mentor?.name || 'Mentor'}{' '}
                          <span className="rating-inline" title="Mentor rating">
                            <Star size={12} fill="#f59e0b" color="#f59e0b" />
                            {rating.toFixed(1)}
                          </span>
                        </div>
                        <div className="mentor-headline">{mentor?.headline}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <span className="badge badge-slate">{slot.category}</span>
                      <span className={`badge ${LEVEL_BADGE_CLASS[slot.level] || 'badge-slate'}`}>
                        {slot.level}
                      </span>
                      {effStatus === 'expired' ? (
                        <span className="badge badge-rose">Expired</span>
                      ) : isOwn ? (
                        <span className="badge badge-amber">Your Slot</span>
                      ) : (
                        <span className="badge badge-emerald">Open</span>
                      )}
                    </div>
                  </div>

                  <h3 className="slot-title">{slot.title}</h3>
                  <p className="slot-desc">{slot.description}</p>
                </div>

                <div>
                  <div className="slot-meta" style={{ marginBottom: 12 }}>
                    <span className="slot-meta-item">
                      <Calendar size={14} />
                      {formatDateTime(slot.startTime)} ({formatRelativeTime(slot.startTime, now)})
                    </span>
                    <span className="slot-meta-item">
                      <Clock size={14} />
                      {slot.durationMinutes} min
                    </span>
                  </div>

                  <div className="slot-footer">
                    <div>
                      <span className="badge badge-primary" style={{ fontSize: '0.82rem', padding: '5px 10px' }}>
                        <Coins size={13} />
                        {slot.creditCost} Credit{slot.creditCost > 1 ? 's' : ''}
                      </span>
                    </div>

                    {isOwn ? (
                      <span className="badge badge-slate">
                        <UserCheck size={13} />
                        Listed by you
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!eligibility.ok}
                        onClick={() => bookSlot(slot.id)}
                      >
                        Book Session
                      </button>
                    )}
                  </div>

                  {!isOwn && !eligibility.ok && (
                    <div className="rule-hint" style={{ color: 'var(--rose)' }}>
                      {eligibility.reason}
                    </div>
                  )}
                  {!isOwn && eligibility.ok && (
                    <div className="rule-hint">
                      <ShieldCheck size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                      Free cancel ≥2h before start; 1 cr fee if cancelled &lt;2h.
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
