// Weekly league. Shared by the page and the server. Points = answers given this week.

/** This week's points decide the league of next week. */
export const TIERS = [
  { name: '브론즈', from: 0 },
  { name: '실버', from: 50 },
  { name: '골드', from: 150 },
  { name: '플래티넘', from: 300 },
  { name: '다이아몬드', from: 600 },
]
/** Points one day can give, so that nobody can run away with (or fake) a huge number. */
const MAX_DAY = 300
/** The board is filled up to this many places with computer rivals. */
const PLACES = 10
const RIVALS = ['연필', '지우개', '공책', '색연필', '형광펜', '필통', '클립', '스티커', '줄자']

/** @typedef {{ nick: string, points: number, me?: boolean, computer?: boolean }} Player */

/** Monday to Sunday around a "YYYY-MM-DD" date, or `back` weeks earlier. @param {string} today @param {number} [back] */
export function weekDays(today, back = 0) {
  const d = new Date(`${today}T00:00:00Z`)
  const monday = d.getTime() - (((d.getUTCDay() + 6) % 7) + back * 7) * 86_400_000
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86_400_000).toISOString().slice(0, 10))
}

/** @param {unknown} days date → answers, possibly sent by a stranger @param {string[]} keys */
export const weekPoints = (days, keys) =>
  keys.reduce((sum, k) => {
    const n = Math.floor(Number(/** @type {Record<string, unknown> | null | undefined} */ (days)?.[k]))
    return sum + (n > 0 ? Math.min(MAX_DAY, n) : 0)
  }, 0)

/** @param {number} points */
export const tierOf = (points) => TIERS.findLastIndex((t) => points >= t.from)

/** Where somebody stands this week. @param {unknown} days @param {string} today */
export function standing(days, today) {
  const week = weekDays(today)
  return { week: week[0], tier: tierOf(weekPoints(days, weekDays(today, 1))), points: weekPoints(days, week) }
}

/** Repeatable number from 0 to 1 for a text. @param {string} s */
function chance(s) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32
}

/**
 * Computer rivals. They are the same on every device and collect their points over the week.
 * @param {string} week @param {number} tier @param {number} elapsed 0 to 1 @returns {Player[]}
 */
function rivals(week, tier, elapsed) {
  const low = TIERS[tier].from * 0.6 + 10
  const high = (TIERS[tier + 1]?.from ?? 1000) * 1.1
  return RIVALS.map((nick) => {
    const seed = `${week}/${tier}/${nick}`
    const target = low + (high - low) * chance(seed) ** 1.5
    // Everybody has a different rhythm.
    return { nick, points: Math.floor(target * elapsed ** (0.8 + chance(`${seed}/pace`) * 0.6)), computer: true }
  })
}

/** Real players first, computers fill the rest. @param {Player[]} players @param {string} week @param {number} tier @param {number} elapsed */
export const board = (players, week, tier, elapsed) =>
  [...players, ...rivals(week, tier, elapsed).slice(0, Math.max(0, PLACES - players.length))].sort((a, b) => b.points - a.points)
