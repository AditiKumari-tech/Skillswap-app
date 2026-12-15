export function formatDateTime(ms) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatTimeOnly(ms) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatRelativeTime(targetMs, nowMs = Date.now()) {
  const diffMs = targetMs - nowMs;
  const absMin = Math.round(Math.abs(diffMs) / 60000);

  if (absMin < 1) {
    return diffMs >= 0 ? 'starting now' : 'just now';
  }
  if (absMin < 60) {
    return diffMs >= 0 ? `in ${absMin}m` : `${absMin}m ago`;
  }
  const absHours = Math.floor(absMin / 60);
  const remMin = absMin % 60;
  if (absHours < 24) {
    const label = remMin > 0 ? `${absHours}h ${remMin}m` : `${absHours}h`;
    return diffMs >= 0 ? `in ${label}` : `${label} ago`;
  }
  const absDays = Math.floor(absHours / 24);
  return diffMs >= 0 ? `in ${absDays}d` : `${absDays}d ago`;
}

export function toLocalDateTimeInputValue(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}
