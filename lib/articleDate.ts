// Article dates are stored/displayed in Beijing time (UTC+8) as YYYY-MM-DD HH:mm:ss.
// Older published articles may still contain ISO strings; keep them displayable and comparable.

const localDatePattern = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

export function nowArticleDate() {
  const shifted = new Date(Date.now() + 8 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 19).replace('T', ' ');
}

export function formatArticleDate(value: string, withTime = true) {
  if (!value) return '';
  const trimmed = value.trim();
  const local = localDatePattern.exec(trimmed);
  if (local) {
    const [, year, month, day, hours = '00', minutes = '00', seconds = '00'] = local;
    return withTime ? `${year}-${month}-${day} ${hours}:${minutes}:${seconds}` : `${year}-${month}-${day}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return value;
  const shifted = new Date(parsed.getTime() + 8 * 60 * 60 * 1000).toISOString();
  return withTime ? shifted.slice(0, 19).replace('T', ' ') : shifted.slice(0, 10);
}

export function articleDateToTimestamp(value: string) {
  if (!value) return 0;
  const local = localDatePattern.exec(value.trim());
  if (local) {
    const [, year, month, day, hours = '00', minutes = '00', seconds = '00'] = local;
    return Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hours) - 8, Number(minutes), Number(seconds));
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}
