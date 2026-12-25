// Which words are worth asking right now? Shared by the page and the notification server.
import { UNITS, WORDS } from '../data/words.js'

/** From this level on a word counts as learned. */
export const LEARNED = 3
export const UNITS_PER_LEVEL = 10

/**
 * Most useful group first: missed, due for review, half-learned, then the next new ones.
 * @param {{ words?: Record<string, { level: number, due?: number, miss?: boolean }>, settings?: { level?: number } } | null} progress
 * @param {number} now
 */
export function wordGroups(progress, now) {
  const known = progress?.words ?? {}
  const level = progress?.settings?.level ?? 1
  const current = UNITS.slice((level - 1) * UNITS_PER_LEVEL, level * UNITS_PER_LEVEL).flatMap((u) => u.words)
  return [
    WORDS.filter((w) => known[w.en]?.miss),
    WORDS.filter((w) => known[w.en]?.level >= LEARNED && (known[w.en].due ?? 0) <= now),
    current.filter((w) => known[w.en]?.level < LEARNED),
    current.filter((w) => !known[w.en]).slice(0, 10),
    // Everything is learned and nothing is due: any word of the level will do.
    current,
  ]
}
