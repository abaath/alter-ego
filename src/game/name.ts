export const MAX_NAME_LENGTH = 24

/**
 * Cleans up a typed name: trims it, collapses repeated spaces, and cuts it
 * to MAX_NAME_LENGTH characters. Falls back to the previous name if empty.
 */
export function normalizeName(input: string, previous: string): string {
  const collapsed = input.trim().replace(/\s+/g, ' ')
  const cut = Array.from(collapsed).slice(0, MAX_NAME_LENGTH).join('').trim()
  return cut === '' ? previous : cut
}
