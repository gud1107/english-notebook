// Which words are worth asking right now? Shared by the page and the notification server.
import { purposeUnits, validPurposes } from '../data/purposes.js'
import { CORE_UNITS, WORDS } from '../data/words.js'

/** @typedef {import('../data/words.js').Word} Word */
/**
 * @typedef {object} Known The part of the saved progress that matters here
 * @property {Record<string, { level: number, due?: number, miss?: boolean }>} [words]
 * @property {Record<string, number>} [stars]
 * @property {{ level?: number, purposes?: string[] }} [settings]
 */

/** From this level on a word counts as learned. */
export const LEARNED = 3
/** How often a question comes from the chosen purposes while both kinds are available. */
export const PURPOSE_SHARE = 0.7
/** New words in play at once, so that they come up in lesson order. */
const NEW_WORDS = 10

/** @template T @param {readonly T[]} items @returns {T[]} */
export function shuffle(items) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** @param {Known | null | undefined} progress */
const levelOf = (progress) => progress?.settings?.level ?? 1

/** @param {unknown} ids @param {number} level */
const wordsFor = (ids, level) => purposeUnits(ids, level).flatMap((u) => u.words)

/** The learner's own word list first, then the chosen purposes. @param {Known | null | undefined} progress */
const purposeWords = (progress) => [
  ...starred(progress),
  ...wordsFor(progress?.settings?.purposes, levelOf(progress)),
]

/** @param {Known | null | undefined} progress */
const starred = (progress) => WORDS.filter((w) => (progress?.stars?.[w.en] ?? 0) > 0)

/**
 * Lets saved words and words of the chosen purposes come up more often. The order within both kinds is kept.
 * @param {Word[]} words @param {Known | null | undefined} progress @returns {Word[]}
 */
export function favorPurposes(words, progress) {
  const chosen = new Set(purposeWords(progress))
  const mine = words.filter((w) => chosen.has(w))
  const others = words.filter((w) => !chosen.has(w))
  const out = []
  while (mine.length && others.length) out.push((Math.random() < PURPOSE_SHARE ? mine : others).shift())
  return /** @type {Word[]} */ ([...out, ...mine, ...others])
}

/**
 * Words to ask, best first: missed, due for review, half-learned, then new ones.
 * @param {Known | null | undefined} progress @param {number} now
 */
export function studyOrder(progress, now) {
  const known = progress?.words ?? {}
  const level = levelOf(progress)
  const purpose = purposeWords(progress)
  const course = CORE_UNITS.filter((u) => u.level === level).flatMap((u) => u.words)
  const pool = [...new Set([...purpose, ...course])]
  /** @param {Word[]} list */
  const fresh = (list) => list.filter((w) => !known[w.en]).slice(0, NEW_WORDS)
  const useful = [
    WORDS.filter((w) => known[w.en]?.miss),
    WORDS.filter((w) => known[w.en]?.level >= LEARNED && (known[w.en].due ?? 0) <= now),
    pool.filter((w) => known[w.en]?.level < LEARNED),
    [...fresh(starred(progress)), ...validPurposes(progress?.settings?.purposes).flatMap((x) => fresh(wordsFor([x.id], level))), ...fresh(course)],
  ].flatMap(shuffle)
  // Learned words that are not due yet only fill up what is left.
  return [...new Set([...favorPurposes([...new Set(useful)], progress), ...favorPurposes(shuffle(pool), progress)])]
}
