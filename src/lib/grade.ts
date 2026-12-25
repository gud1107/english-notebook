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

/** True when the Korean keyboard is still on, which is not a spelling mistake. */
export const hasHangul = (s: string) => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/.test(s)
