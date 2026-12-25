import { describe, expect, it } from 'vitest'
import { nextClock, nextRing, ringTimes } from '../server/schedule.js'

const iso = (t?: number) => t && new Date(t).toISOString()
const MON = Date.UTC(2026, 0, 5) // Monday 09:00 in Seoul

describe('alarm times', () => {
  it('uses the weekday of the learner, not of UTC', () => {
    // Tuesday 06:00 in Seoul is still Monday in UTC.
    expect(iso(nextRing({ time: '06:00', days: 1 << 2, tz: 'Asia/Seoul' }, MON))).toBe('2026-01-05T21:00:00.000Z')
  })
  it('waits a full week when today\'s time has passed', () => {
    expect(iso(nextRing({ time: '08:59', days: 1 << 1, tz: 'Asia/Seoul' }, MON))).toBe('2026-01-11T23:59:00.000Z')
    expect(iso(nextRing({ time: '09:01', days: 1 << 1, tz: 'Asia/Seoul' }, MON))).toBe('2026-01-05T00:01:00.000Z')
  })
  it('rings on every chosen day of a week', () => {
    const weekdays = 0b0111110
    expect(ringTimes({ time: '07:00', days: weekdays, tz: 'Asia/Seoul' }, MON, MON + 7 * 86_400_000)).toHaveLength(5)
  })
  it('keeps the clock time when daylight saving starts', () => {
    const times = ringTimes({ time: '08:00', days: 127, tz: 'America/New_York' }, Date.UTC(2026, 2, 7), Date.UTC(2026, 2, 9))
    expect(times.map(iso)).toEqual(['2026-03-07T13:00:00.000Z', '2026-03-08T12:00:00.000Z'])
  })
  it('picks today or tomorrow for a one-time alarm', () => {
    expect(iso(nextClock('23:00', 'Asia/Seoul', MON))).toBe('2026-01-05T14:00:00.000Z')
    expect(iso(nextClock('00:00', 'Asia/Seoul', MON))).toBe('2026-01-05T15:00:00.000Z')
    expect(iso(nextRing({ time: '23:00', days: 0, tz: 'Asia/Seoul', onceAt: '2026-01-05T14:00:00Z' }, MON))).toBe('2026-01-05T14:00:00.000Z')
  })
})
