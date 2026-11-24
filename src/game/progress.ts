/** How full a bar should be, from 0 to 100. Invalid input gives 0. */
export function progressPercent(current: number, max: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(max) || max <= 0) {
    return 0
  }
  const percent = (current / max) * 100
  return Math.min(100, Math.max(0, percent))
}
