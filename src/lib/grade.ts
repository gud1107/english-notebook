import { SYNONYMS } from '../data/synonyms'
import type { Need } from '../data/talks'

export interface Mark {
  ch: string
  ok: boolean
}

export interface Grade {
  ok: boolean
  /** Correct, but worth pointing out (capital letter or another accepted spelling). */
  note?: 'case' | 'alt'
  /** What the learner typed; ok=false letters should not be there. */
  typed: Mark[]
  /** The correct answer; ok=false letters were missing or wrong. */
  answer: Mark[]
}

/** Remove differences that are not spelling: spacing, curly quotes, final punctuation. */
export function tidy(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[\u2018\u2019\u02bc`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*[.!?]+$/, '')
}

/** Letter-level comparison based on the longest common subsequence. */
export function diff(typed: string, answer: string): { typed: Mark[]; answer: Mark[] } {
  const a = typed.toLowerCase()
  const b = answer.toLowerCase()
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
  const t = [...typed].map((ch) => ({ ch, ok: false }))
  const w = [...answer].map((ch) => ({ ch, ok: false }))
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      t[i++].ok = true
      w[j++].ok = true
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) i++
    else j++
  }
  return { typed: t, answer: w }
}

/** Spelling must match exactly. Only letter case and final punctuation are forgiven. */
export function grade(input: string, answer: string, alt: string[] = []): Grade {
  const typed = tidy(input)
  const right = tidy(answer)
  const marks = diff(typed, right)
  if (typed === right) return { ok: true, ...marks }
  if (typed.toLowerCase() === right.toLowerCase()) return { ok: true, note: 'case', ...marks }
  if (alt.some((x) => tidy(x).toLowerCase() === typed.toLowerCase())) return { ok: true, note: 'alt', ...marks }
  return { ok: false, ...marks }
}

/** The synonym that was given instead of the word, or undefined. */
export const synonymIn = (answers: string[], word: string) =>
  SYNONYMS[word]?.find((s) => answers.some((a) => tidy(a).toLowerCase().replace(/^(to|an?|the) /, '') === s))

/** True when the Korean keyboard is still on, which is not a spelling mistake. */
export const hasHangul = (s: string) => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/.test(s)

const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ')

/** Spoken words as comparable tokens: "I'm" = "I am", "9" = "nine". */
const tokens = (s: string) =>
  tidy(s)
    .toLowerCase()
    .replace(/\bcan(no|')t\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/n't\b/g, ' not')
    .replace(/'m\b/g, ' am')
    .replace(/'re\b/g, ' are')
    .replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have')
    .replace(/'d\b/g, ' would')
    .replace(/\blet's\b/g, 'let us')
    .replace(/\b(it|that|he|she|what|where|who|there)'s\b/g, '$1 is')
    .replace(/[^a-z0-9' ]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((t) => NUMBERS[Number(t)] ?? t)

/** Speech recognition mishears small words, so most of the sentence is enough. */
const SPOKEN_SHARE = 0.75

/** Compares what the browser heard (several guesses) with the sentence, word by word. */
export function gradeSpeech(heard: string[], sentence: string): { ok: boolean; words: Mark[] } {
  const words = sentence.split(' ')
  const target = words.flatMap((w, owner) => tokens(w).map((t) => ({ t, owner })))
  let best: { hits: number; words: Mark[] } = { hits: -1, words: [] }
  for (const guess of heard) {
    const said = tokens(guess)
    const lcs = Array.from({ length: target.length + 1 }, () => new Array<number>(said.length + 1).fill(0))
    for (let i = target.length - 1; i >= 0; i--)
      for (let j = said.length - 1; j >= 0; j--)
        lcs[i][j] = target[i].t === said[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    const missing = new Set<number>()
    let i = 0
    let j = 0
    while (i < target.length) {
      if (j < said.length && target[i].t === said[j]) {
        i++
        j++
      } else if (j < said.length && lcs[i][j + 1] > lcs[i + 1][j]) j++
      else missing.add(target[i++].owner)
    }
    if (lcs[0][0] > best.hits) best = { hits: lcs[0][0], words: words.map((ch, k) => ({ ch, ok: !missing.has(k) })) }
  }
  return { ok: best.hits / target.length >= SPOKEN_SHARE, words: best.words }
}

const phrase = (s: string) => ` ${tokens(s).join(' ')} `

/** Which required parts of a free answer are there? Contractions and capitals do not matter. */
export const checkNeeds = (answer: string, need: Need[]) => {
  const said = phrase(answer)
  return need.map((n) => ({ label: n.label, ok: n.any.some((x) => said.includes(phrase(x))) }))
}

/** Words that sound the same. The browser writes down whichever it likes. */
const SAME_SOUND = `sea see|son sun|meet meat|right write|hear here|buy by bye|week weak|two to too|four for|eight ate|flour flower|blue blew
know no|new knew|one won|red read|mail male|wait weight|whole hole|hour our|sale sail|tail tale|plane plain|eye i|bear bare|brake break
role roll|site sight cite|there their|wear where|piece peace|steel steal|fair fare|pair pear|sent cent scent|through threw|wood would
cash cache|road rode|berry bury|rain reign|principal principle|weather whether|board bored`
  .split(/[|\n]/)
  .map((s) => s.split(' '))

/** True when one of the guesses is or contains the word, or a word that sounds the same. */
export const saidWord = (heard: string[], word: string) => {
  const same = SAME_SOUND.find((g) => g.includes(word.toLowerCase())) ?? [word]
  return heard.some((g) => same.some((w) => phrase(g).includes(phrase(w))))
}

/** Small advice on an answer whose content is fine. */
export function adviceFor(answer: string, spoken: boolean): string[] {
  const a = tidy(answer)
  const out = []
  if (/^(i want|give me)\b/i.test(a)) out.push('부탁할 때는 "I would like ..."나 "Can I have ...?"가 더 공손해요.')
  if (spoken) return out
  if (/^[a-z]/.test(a)) out.push('문장의 첫 글자는 대문자로 써요.')
  if (/\bi\b/.test(a)) out.push('"나"를 뜻하는 I는 언제나 대문자로 써요.')
  if (!/[.!?]$/.test(answer.trim())) out.push('문장 끝에는 마침표나 물음표를 붙여요.')
  return out.slice(0, 2)
}
