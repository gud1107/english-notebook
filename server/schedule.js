// When does an alarm ring? Shared by the server and the alarm screen.

/**
 * @typedef {object} AlarmTime
 * @property {string} time "HH:MM" in the learner's own time zone
 * @property {number} days Bit 0 = Sunday … bit 6 = Saturday. 0 = ring once.
 * @property {string} tz IANA time zone
 * @property {string | Date | null} [onceAt] For days = 0: the single moment it rings
 */

export const EVERY_DAY = 127
const DAY = 86_400_000

/** Minutes between UTC and the zone at a given moment. @param {number} at @param {string} tz */
function offset(at, tz) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    })
      .formatToParts(at)
      .map((x) => [x.type, Number(x.value)]),
  )
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(at / 60_000) * 60_000
}

/**
 * Every moment the clock shows `time` on a chosen weekday, after `from` and up to `to`.
 * @param {AlarmTime} alarm @param {number} from @param {number} to @returns {number[]}
 */
export function ringTimes(alarm, from, to) {
  if (alarm.days === 0) {
    const at = alarm.onceAt ? new Date(alarm.onceAt).getTime() : NaN
    return at > from && at <= to ? [at] : []
  }
  return clockTimes(alarm, from, to)
}

/** @param {AlarmTime} alarm @param {number} from @param {number} to */
function clockTimes({ time, days, tz }, from, to) {
  const [h, m] = time.split(':').map(Number)
  const out = []
  const first = Math.floor((from + offset(from, tz)) / DAY)
  const last = Math.floor((to + offset(to, tz)) / DAY)
  for (let d = first; d <= last; d++) {
    // 1970-01-01 was a Thursday.
    if (!(days & (1 << ((d + 4) % 7)))) continue
    const wall = d * DAY + (h * 60 + m) * 60_000
    // Second pass corrects days on which the clocks change.
    const guess = wall - offset(wall, tz)
    const at = wall - offset(guess, tz)
    if (at > from && at <= to) out.push(at)
  }
  return out
}

/** The next time the clock shows `time`, for an alarm that rings once. @param {string} time @param {string} tz @param {number} now */
export const nextClock = (time, tz, now) => clockTimes({ time, tz, days: EVERY_DAY }, now, now + 2 * DAY)[0]

/** @param {AlarmTime} alarm @param {number} now @returns {number | undefined} */
export const nextRing = (alarm, now) => ringTimes(alarm, now, now + 8 * DAY)[0]

/** @param {string} tz */
export function validZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}
