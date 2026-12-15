/**
 * Local calendar date utilities (YYYY-MM-DD) to avoid UTC midnight drift.
 */

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidYmd(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function addDaysToDateString(baseYmd: string, days: number): string {
  const [y, m, d] = baseYmd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function diffDays(fromYmd: string, toYmd: string): number {
  const [fy, fm, fd] = fromYmd.split('-').map(Number);
  const [ty, tm, td] = toYmd.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export function formatRelativeReviewDate(nextReviewAt: string, todayStr: string = getLocalDateString()): string {
  if (!isValidYmd(nextReviewAt)) return '待安排';
  const delta = diffDays(todayStr, nextReviewAt);
  if (delta < 0) return `逾期 ${Math.abs(delta)} 天`;
  if (delta === 0) return '今日到期';
  if (delta === 1) return '明天复习';
  return `${delta} 天后`;
}

export function formatDisplayDate(isoOrYmd: string | null): string {
  if (!isoOrYmd) return '';
  if (isValidYmd(isoOrYmd)) {
    const [, m, d] = isoOrYmd.split('-');
    return `${Number(m)}月${Number(d)}日`;
  }
  const dt = new Date(isoOrYmd);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getDate()).padStart(2, '0')}`;
}
