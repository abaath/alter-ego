// Dates are local calendar days stored as 'YYYY-MM-DD' strings ("date keys").
// These functions never read the clock; callers pass dates in.

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Local calendar date of a Date object, e.g. '2026-11-23'. Never uses UTC. */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Noon on the given local day, so daylight-saving changes can't shift the date. */
function fromDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

/** True only for a real calendar date written as YYYY-MM-DD. */
export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  return toDateKey(fromDateKey(value)) === value
}

/** The date key `days` calendar days after `key` (negative goes backwards). */
export function addDays(key: string, days: number): string {
  const date = fromDateKey(key)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

/** The Monday of the week containing `key`. */
export function startOfWeek(key: string): string {
  const dayOfWeek = fromDateKey(key).getDay() // 0 = Sunday, 1 = Monday, ...
  const daysSinceMonday = (dayOfWeek + 6) % 7
  return addDays(key, -daysSinceMonday)
}
