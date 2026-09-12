/**
 * Locale-aware formatting. Everything here takes the language explicitly so the helpers stay
 * pure and callers can memoize them; screens get the language from `useTranslation()`.
 */

const DATE_STYLE = { day: '2-digit', month: 'short', year: 'numeric' };
const MINUTE_IN_MS = 60 * 1000;
const TIME_STYLE = { hour: '2-digit', minute: '2-digit' };
const DATE_TIME_STYLE = { ...DATE_STYLE, ...TIME_STYLE };

/**
 * The API serialises UTC timestamps without an offset, so `new Date(value)` would read them as
 * local time and shift a near-midnight value by a whole day in UTC+7.
 */
function toDate(value) {
  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/.test(value);
  return new Date(hasOffset ? value : `${value}Z`);
}

export function formatDate(value, language, fallback = '—') {
  if (!value) return fallback;
  return new Intl.DateTimeFormat(language, DATE_STYLE).format(toDate(value));
}

export function formatDateTime(value, language, fallback = '—') {
  if (!value) return fallback;
  return new Intl.DateTimeFormat(language, DATE_TIME_STYLE).format(toDate(value));
}

/**
 * Clock time alone. Board badges read `ETA 14:00`: the row has no space for a date, and the day
 * is one click away in the detail dialog.
 */
export function formatTime(value, language, fallback = '—') {
  if (!value) return fallback;
  return new Intl.DateTimeFormat(language, TIME_STYLE).format(toDate(value));
}

/** Vietnamese dong has no minor unit, so amounts are always whole numbers. */
export function formatCurrency(value, language = 'vi', currency = 'VND') {
  return new Intl.NumberFormat(language, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

/** `<input type="date">` wants `yyyy-MM-dd`. */
export function toDateInput(value) {
  return value ? toDate(value).toISOString().slice(0, 10) : '';
}

/**
 * `<input type="datetime-local">` shows local wall-clock time, so the UTC instant has to be
 * shifted by the browser's offset before it is sliced — `toISOString` would show UTC.
 */
export function toDateTimeInput(value) {
  if (!value) return '';
  const local = toDate(value).getTime() - new Date().getTimezoneOffset() * MINUTE_IN_MS;
  return new Date(local).toISOString().slice(0, 16);
}

/** The reverse: what such an input hands back is local wall-clock time, and the API stores UTC. */
export function fromDateTimeInput(value) {
  return value ? new Date(value).toISOString() : null;
}
