import { PURPOSES, purposeUnits, unitsOf } from '../src/data/purposes'
import { studyOrder } from '../src/lib/pick'
import { describe, expect, it } from 'vitest'
import { LESSONS } from '../src/data/grammar'
import { SENTENCES } from '../src/data/sentences'
import { levelOf, levelOfLesson, LEVELS } from '../src/data/levels'
import { afterMistake, harderKind, planFor, STUDY_MODES } from '../src/lib/modes'
import { CORE_UNITS, UNITS, WORDS, type Word } from '../src/data/words'
import { BADGES, bestStreak, buy, claim, gems, ITEMS, wear, worn } from '../src/lib/goals'
import { board, standing, weekDays, weekPoints } from '../src/lib/league'
import { adviceFor, checkNeeds, grade, gradeSpeech, hasHangul, saidWord, synonymIn } from '../src/lib/grade'
import {
  answerGrammar, answerSentence, answerWord, dueWords, emptyProgress, isStarred, mergeProgress, missedGrammar, missedWords, parseProgress, retryCount, setSettings, starredWords,
  answerSound, compare, itemKeys, seeWord, setVia, missedSentences, sentenceKey, starredSentences, streak, toggleStar, vocabulary, unitStats, wordState,
} from '../src/lib/progress'
import { packNew, readMessage, todayText, unpackNew, writeMessage } from '../src/lib/message'
import { links, take, type Box } from '../src/lib/qr'
import { randomSteps } from '../src/lib/random'
import { choicesFor, scramble } from '../src/lib/quiz'

const DAY = 86_400_000
const NOW = new Date(2026, 0, 10, 12).getTime()

describe('grade', () => {
  it('requires exact spelling', () => {
    expect(grade('friend', 'friend').ok).toBe(true)
    for (const wrong of ['freind', 'frend', 'friends', 'friendd', '', 'fri end']) expect(grade(wrong, 'friend').ok, wrong).toBe(false)
  })
  it('forgives case, outer spaces and final punctuation only', () => {
    expect(grade(' monday ', 'Monday')).toMatchObject({ ok: true, note: 'case' })
    expect(grade('Hello!', 'hello').ok).toBe(true)
    expect(grade('don’t', "don't").ok).toBe(true)
    expect(grade('dont', "don't").ok).toBe(false)
  })
  it('accepts other correct spellings with a note', () => {
    expect(grade('grey', 'gray', ['grey'])).toMatchObject({ ok: true, note: 'alt' })
  })
  it('points at the wrong letters', () => {
    const g = grade('wensday', 'Wednesday')
    expect(g.answer.filter((m) => !m.ok).map((m) => m.ch)).toEqual(['d', 'e'])
    expect(g.typed.every((m) => m.ok)).toBe(true)
  })
  it('detects the Korean keyboard', () => {
    expect(hasHangul('ㅗ디ㅣㅐ')).toBe(true)
    expect(hasHangul('hello')).toBe(false)
  })
})

describe('progress', () => {
  it('needs spelling, not just multiple choice, to learn a word', () => {
    let p = emptyProgress()
    for (let i = 0; i < 5; i++) p = answerWord(p, 'hello', true, 'choice', NOW)
    expect(wordState(p, 'hello').level).toBe(2)
    p = answerWord(p, 'hello', true, 'spell', NOW)
    expect(wordState(p, 'hello')).toMatchObject({ level: 3, due: NOW + DAY })
  })
  it('only lengthens the review gap when a review was due', () => {
    let p = emptyProgress()
    for (let i = 0; i < 6; i++) p = answerWord(p, 'hello', true, 'spell', NOW)
    expect(wordState(p, 'hello').level).toBe(3)
    expect(dueWords(p, NOW)).toHaveLength(0)
    expect(dueWords(p, NOW + DAY).map((w) => w.en)).toEqual(['hello'])
    p = answerWord(p, 'hello', true, 'spell', NOW + DAY)
    expect(wordState(p, 'hello')).toMatchObject({ level: 4, due: NOW + 4 * DAY })
  })
  it('collects missed words until they are answered correctly', () => {
    let p = answerWord(emptyProgress(), 'cat', false, 'spell', NOW)
    expect(missedWords(p).map((w) => w.en)).toEqual(['cat'])
    p = answerWord(p, 'cat', true, 'choice', NOW)
    expect(missedWords(p)).toEqual([])
  })
  it('reaches 100% only when all ten words are learned', () => {
    let p = emptyProgress()
    for (const w of UNITS[0].words) for (let i = 0; i < 3; i++) p = answerWord(p, w.en, true, 'spell', NOW)
    expect(unitStats(p, UNITS[0])).toEqual({ learned: 10, total: 10, pct: 100 })
  })
  it('counts the streak and keeps it alive until today is over', () => {
    let p = emptyProgress()
    for (const d of [1, 2, 3, 5]) p = answerGrammar(p, 'g01', 0, true, NOW - d * DAY)
    expect(streak(p, NOW)).toBe(3)
    expect(streak(answerGrammar(p, 'g01', 1, true, NOW), NOW)).toBe(4)
  })
  it('survives a save and load round trip', () => {
    const p = answerGrammar(answerWord(emptyProgress(), 'dog', true, 'spell', NOW), 'g02', 3, false, NOW)
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p)
  })
  it('rejects foreign files and drops damaged entries', () => {
    for (const bad of [null, 1, [], {}, { v: 2, words: {}, days: {} }]) expect(parseProgress(bad)).toBeNull()
    const p = parseProgress({ v: 1, words: { dog: { level: 'x' }, cat: null }, days: { a: 'b' }, tests: [null] })
    expect(p).toEqual(emptyProgress())
  })
})

describe('quiz', () => {
  it('offers four different choices including the answer', () => {
    const pool = UNITS[0].words
    for (const w of pool) {
      const c = choicesFor(w, pool)
      expect(new Set(c.map((x) => x.ko)).size).toBe(4)
      expect(c).toContain(w)
    }
  })
  it('never shows a sentence already in order', () => {
    for (const w of UNITS.flatMap((u) => u.words)) {
      const s = scramble(w.ex)
      expect(s.join(' ')).not.toBe(w.ex)
      expect([...s].sort()).toEqual(w.ex.split(' ').sort())
    }
  })
})

describe('levels', () => {
  it('puts every unit and lesson in exactly one level', () => {
    expect(LEVELS.flatMap((l) => l.units)).toEqual(CORE_UNITS)
    expect(LEVELS.flatMap((l) => l.lessons)).toEqual(LESSONS)
    expect(LEVELS.map((l) => l.n)).toEqual([1, 2, 3, 4])
  })
  it('falls back to level 1 for old saves and nonsense', () => {
    const old = { ...emptyProgress(), settings: { goal: 30 } }
    expect(parseProgress(old)!.settings).toMatchObject({ level: 1, goal: 30 })
    expect(parseProgress({ ...old, settings: { level: 9 } })!.settings.level).toBe(1)
  })
})

describe('merging two devices', () => {
  const phone = answerGrammar(answerWord(answerWord(emptyProgress(), 'dog', true, 'spell', NOW), 'dog', true, 'spell', NOW), 'g01', 0, true, NOW)
  const laptop = answerWord(answerWord(emptyProgress(), 'cat', true, 'spell', NOW), 'dog', true, 'choice', NOW + 5)

  it('keeps study from both and prefers the copy with more answers', () => {
    const m = mergeProgress(phone, laptop)
    expect(m.words.cat.level).toBe(1)
    expect(m.words.dog.level).toBe(2)
    expect(m.grammar.g01).toEqual({ 0: true })
    expect(m.days).toEqual({ '2026-01-10': 3 })
  })
  it('gives the same result in either order and when repeated', () => {
    const m = mergeProgress(phone, laptop)
    expect(mergeProgress(laptop, phone)).toEqual(m)
    expect(mergeProgress(m, laptop)).toEqual(m)
  })
  it('uses the most recently changed settings', () => {
    const a = setSettings(phone, { level: 3 }, NOW)
    const b = setSettings(laptop, { level: 2 }, NOW + 1)
    expect(mergeProgress(a, b).settings.level).toBe(2)
  })
})

describe("today's message", () => {
  let p = emptyProgress()
  p = answerWord(p, 'cat', false, 'choice', NOW - DAY)
  p = answerWord(p, 'dog', true, 'spell', NOW)
  p = answerWord(p, 'milk', false, 'spell', NOW)
  p = answerWord(p, 'milk', true, 'spell', NOW, true)
  p = answerSentence(p, 'dog', true, NOW)
  p = answerSentence(p, 'talk/cafe/0', true, NOW)
  p = answerSentence(p, 'talk/cafe/1', true, NOW)
  p = answerSentence(p, 'pattern/can-i-have/0', true, NOW)
  p = answerGrammar(p, 'g01', 0, true, NOW)
  p = answerGrammar(p, 'g01', 1, false, NOW)
  p = answerSound(p, 'r-l', true, NOW)

  it('lists what was studied today, and only today', () => {
    const text = todayText(p, NOW)
    expect(text).toContain('1월 10일')
    expect(text).toContain('오늘 10문제 (목표 20문제), 연속 2일')
    expect(text).toMatch(/맞힌 단어 1개\ndog /)
    expect(text).toMatch(/다시 볼 단어 1개\nmilk /)
    expect(text).toContain('문법\nam, is, are 1문제\n\n다시 볼 문법\nam, is, are 1문제')
    expect(text).toMatch(/회화\n.+ 2문장/)
    expect(text).toContain('Can I have ...? 1문장')
    expect(text).toContain('R과 L')
    expect(text).not.toContain('cat ')
    expect(todayText(p, NOW + DAY)).toContain('아직 푼 문제가 없어요')
  })
  it('brings the whole record back, also from the middle of a chat with broken lines', async () => {
    const sent = await writeMessage(p, NOW)
    const pasted = `[친구] [오후 3:10]\n${sent.replace(/(.{60})/g, '$1\n')}\n고마워!`
    const got = await readMessage(pasted)
    if (typeof got === 'string') throw new Error(got)
    expect(mergeProgress(emptyProgress(), got).words.milk).toMatchObject({ ok: 1, no: 1, miss: true })
    expect({ ...got, words: {} }).toEqual({ ...p, words: {} })
    // Nothing changes on the device that sent it.
    expect(mergeProgress(p, got)).toEqual(p)
  })
  it('notices texts without a code and codes that were cut', async () => {
    const sent = await writeMessage(p, NOW)
    expect(await readMessage('안녕하세요')).toBe('none')
    expect(await readMessage(sent.slice(0, -20))).toBe('cut')
    expect(await readMessage(`${sent.slice(0, -40)}]`)).toBe('cut')
  })
  it('stays sendable even when everything has been studied', async () => {
    let all = emptyProgress()
    WORDS.forEach((w, i) => {
      for (let k = 0; k < 3; k++) all = answerWord(all, w.en, (i + k) % 5 > 0, 'spell', NOW - ((i * 7919) % 90) * DAY - i * 61_234)
      all = answerSentence(all, w.en, i % 4 > 0, NOW)
    })
    const length = (await writeMessage(all, NOW)).length
    expect(length).toBeLessThan(20_000)
  })
})

describe('QR codes', () => {
  const day = new Date(2026, 11, 29, 14).getTime()
  it('joins the pieces in any order and refuses cut ones', () => {
    const z = Uint8Array.from({ length: 1500 }, (_, i) => (i % 500 < 3 ? 0 : (i * 37) % 256))
    const parts = links('https://x/', z).map(([a, b]) => (a + b).split('#/in/')[1])
    let box: Box | undefined
    let got: Uint8Array | undefined
    for (const p of [parts[2], parts[0], parts[0], parts[1]]) ({ box, z: got } = take(p, box)!)
    expect([...got!]).toEqual([...z])
    expect(take(parts[0].replace(/\d+$/, ''), undefined)).toBeUndefined()
  })

  it('sends only what is new since the last time', async () => {
    let p = answerWord(emptyProgress(), 'water', true, 'choice', day)
    p = answerGrammar(p, LESSONS[0].id, 0, true, day)
    const first = await packNew(p, [])
    expect(mergeProgress(emptyProgress(), (await unpackNew(first.z!))!)).toEqual({ ...p, words: first.news.words })
    expect((await packNew(p, first.marks)).z).toBeUndefined()
    const later = answerWord(p, 'bread', false, 'choice', day + 60_000)
    const next = await packNew(later, first.marks)
    expect(Object.keys(next.news.words)).toEqual(['bread'])
    expect(next.news.today.done).toEqual({ 'w/bread': false })
    const both = mergeProgress(first.news, next.news)
    expect(both.days).toEqual(later.days)
    expect(both.today).toEqual(later.today)
    expect((await packNew(emptyProgress(), [])).z).toBeUndefined()
  })

  it('leaves the settings on the phone alone unless they were changed', async () => {
    const phone = setSettings(emptyProgress(), { level: 3 }, day)
    const plain = await packNew(answerWord(emptyProgress(), 'water', true, 'choice', day), [])
    expect(mergeProgress(phone, plain.news).settings.level).toBe(3)
    const changed = await packNew(setSettings(emptyProgress(), { level: 2 }, day + 1), [])
    expect(mergeProgress(phone, changed.news).settings.level).toBe(2)
  })
})

describe('random questions', () => {
  it('mix words, sentences and grammar up to the chosen level, without repeats', () => {
    for (const level of [1, 2, 3, 4]) {
      const p = answerWord(setSettings(emptyProgress(), { level }, NOW), UNITS[0].words[0].en, true, 'choice', NOW)
      const seen = { word: 0, sentence: 0, grammar: 0 }
      const levels = new Set<number>()
      for (let i = 0; i < 100; i++) {
        const steps = randomSteps(p, 10)
        expect(steps).toHaveLength(10)
        expect(new Set(steps.map((s) => ('lesson' in s ? `${s.lesson.id}/${s.index}` : `${s.word.en}/${s.kind === 'order'}`))).size).toBe(10)
        for (const s of steps) {
          if ('lesson' in s) {
            seen.grammar++
            expect(LEVELS.find((l) => l.lessons.includes(s.lesson))!.n).toBeLessThanOrEqual(level)
            continue
          }
          const unit = UNITS.find((u) => u.words.includes(s.word))
          if (unit) levels.add(unit.level)
          if (s.kind === 'order') seen.sentence++
          else {
            seen.word++
            // Only words that were met before have to be spelled.
            if (s.kind === 'spell') expect(p.words[s.word.en]).toBeDefined()
          }
        }
      }
      expect([...levels].sort()).toEqual([1, 2, 3, 4].slice(0, level))
      expect(Math.min(seen.word, seen.sentence, seen.grammar)).toBeGreaterThan(150)
    }
  })
})

describe('study purposes', () => {
  const asked = (settings: object, words: Record<string, { level: number; miss?: boolean }> = {}) =>
    Array.from({ length: 400 }, () => studyOrder({ settings, words }, NOW).slice(0, 10)).flat()
  const share = (list: Word[], ids: string[]) => {
    const mine = new Set(purposeUnits(ids, 1).flatMap((u) => u.words))
    return list.filter((w) => mine.has(w)).length / list.length
  }

  it('refer to existing units and use every purpose unit', () => {
    for (const p of PURPOSES) expect(unitsOf(p).every(Boolean), p.id).toBe(true)
    const used = new Set(PURPOSES.flatMap((p) => p.units))
    expect(UNITS.filter((u) => !CORE_UNITS.includes(u) && !used.has(u.id))).toEqual([])
  })

  it('ask words of the chosen purposes about 70% of the time', () => {
    for (const id of ['toeic', 'toefl']) {
      expect(share(asked({ level: 1, purposes: [id] }), [id])).toBeCloseTo(0.7, 1)
      expect(share(asked({ level: 1 }), [id])).toBe(0)
    }
  })

  it('still favour the purpose when many other words were missed', () => {
    const missed = Object.fromEntries(UNITS.slice(0, 5).flatMap((u) => u.words).map((w) => [w.en, { level: 1, miss: true }]))
    expect(share(asked({ level: 1, purposes: ['toefl'] }, missed), ['toefl'])).toBeGreaterThan(0.6)
  })

  it('without a purpose ask the words of the level, each once', () => {
    for (const level of LEVELS) {
      const words = level.units.flatMap((u) => u.words)
      const order = studyOrder({ settings: { level: level.n } }, NOW)
      expect(order).toHaveLength(words.length)
      expect(new Set(order)).toEqual(new Set(words))
    }
  })

  it('start at the level of the learner', () => {
    expect(purposeUnits(['toeic'], 1)[0].level).toBe(3)
    expect(purposeUnits(['daily'], 3)[0].level).toBe(3)
    expect(purposeUnits(['daily'], 3).at(-1)!.level).toBe(2)
  })

  it('take turns when several are chosen', () => {
    const [first, second] = purposeUnits(['travel', 'toeic'], 1)
    expect([first.id, second.id]).toEqual(['u15', 'u28'])
    const list = asked({ level: 1, purposes: ['travel', 'toeic'] })
    for (const id of ['travel', 'toeic']) expect(share(list, [id])).toBeGreaterThan(0.25)
  })

  it('survive saving, and unknown ones are dropped', () => {
    const p = setSettings(emptyProgress(), { purposes: ['toeic', 'nope'] })
    expect(parseProgress(JSON.parse(JSON.stringify(p)))!.settings.purposes).toEqual(['toeic'])
    expect(parseProgress({ ...emptyProgress(), settings: { level: 2, purposes: 'x' } })!.settings.purposes).toEqual([])
  })
})

describe('practise again', () => {
  it('keeps a mistake marked until it is right at the first try', () => {
    let p = answerWord(emptyProgress(), 'cat', false, 'choice', NOW)
    p = answerWord(p, 'cat', true, 'choice', NOW, true)
    expect(missedWords(p).map((w) => w.en)).toEqual(['cat'])
    expect(missedWords(answerWord(p, 'cat', true, 'choice', NOW))).toEqual([])
  })
  it('does the same for sentences and grammar', () => {
    let p = answerSentence(emptyProgress(), 'cat', false, NOW)
    p = answerGrammar(p, 'g02', 3, false, NOW)
    p = answerGrammar(answerSentence(p, 'cat', true, NOW, true), 'g02', 3, true, NOW, true)
    expect(retryCount(p)).toBe(2)
    expect(missedGrammar(p).map((x) => [x.lesson.id, x.index])).toEqual([['g02', 3]])
    p = answerGrammar(answerSentence(p, 'cat', true, NOW), 'g02', 3, true, NOW)
    expect(retryCount(p)).toBe(0)
  })
  it('does not mark a word that was only repeated', () => {
    expect(retryCount(answerWord(emptyProgress(), 'cat', true, 'choice', NOW, true))).toBe(0)
  })
})

describe('own word list', () => {
  it('asks saved words more often, even from another level', () => {
    const p = toggleStar(emptyProgress(), 'hypothesis', NOW)
    const first = Array.from({ length: 300 }, () => studyOrder(p, NOW)[0].en)
    expect(first.filter((w) => w === 'hypothesis').length / 300).toBeGreaterThan(0.55)
  })
  it('keeps the latest choice when devices are merged', () => {
    const on = toggleStar(emptyProgress(), 'cat', NOW)
    const off = toggleStar(on, 'cat', NOW + 1)
    for (const m of [mergeProgress(on, off), mergeProgress(off, on)]) expect(isStarred(m, 'cat')).toBe(false)
    expect(isStarred(parseProgress(JSON.parse(JSON.stringify(on)))!, 'cat')).toBe(true)
  })
})

describe('speaking', () => {
  it('accepts other ways to write the same speech', () => {
    expect(gradeSpeech(["I'm not tired"], 'No, I am not tired.').ok).toBe(true)
    expect(gradeSpeech(['the grocery store opens at 9'], 'The grocery store opens at nine.')).toMatchObject({ ok: true })
    expect(gradeSpeech(['we can not assume that the answer is correct'], 'We cannot assume that the answer is correct.').words.every((w) => w.ok)).toBe(true)
  })
  it('uses the best guess and shows the missing words', () => {
    const r = gradeSpeech(['something else', 'she is my friend'], 'She is my best friend.')
    expect(r.ok).toBe(true)
    expect(r.words.filter((w) => !w.ok).map((w) => w.ch)).toEqual(['best'])
  })
  it('rejects other sentences and silence', () => {
    for (const x of [[], [''], ['good morning'], ['she is']]) expect(gradeSpeech(x, 'She is my best friend.').ok).toBe(false)
  })
  it('recognises every example sentence', () => {
    for (const w of WORDS) expect(gradeSpeech([w.ex.toLowerCase().replace(/[.,!?]/g, '')], w.ex), w.ex).toMatchObject({ ok: true })
  })
})

describe('sentences without a word', () => {
  it('are reviewed after a mistake and can be saved', () => {
    const [s] = SENTENCES
    let p = answerSentence(emptyProgress(), s.en, false, NOW)
    expect(missedSentences(p)).toEqual([s])
    p = answerSentence(toggleStar(toggleStar(p, sentenceKey(s), NOW), sentenceKey(WORDS[0]), NOW), s.en, true, NOW)
    expect(missedSentences(p)).toEqual([])
    expect(starredSentences(p)).toEqual([WORDS[0], s])
    expect(starredWords(p)).toEqual([])
  })
})

describe('free answers', () => {
  const need = [{ label: 'ask', any: ['can i', 'i would like'] }, { label: 'coffee', any: ['coffee'] }]
  it('accept different wordings and name what is missing', () => {
    for (const a of ['Can I have a coffee, please?', "I'd like a coffee"]) expect(checkNeeds(a, need).every((x) => x.ok), a).toBe(true)
    expect(checkNeeds('Coffeepot', need).map((x) => x.ok)).toEqual([false, false])
    expect(checkNeeds('A coffee.', need).map((x) => x.ok)).toEqual([false, true])
  })
  it('give advice only where it helps', () => {
    expect(adviceFor('I would like a coffee.', false)).toEqual([])
    expect(adviceFor('hot please', true)).toEqual([])
    expect(adviceFor('i want coffee', false)).toHaveLength(2)
  })
  it('hear a word and its homophones, but not a neighbour sound', () => {
    expect(saidWord(['write'], 'right')).toBe(true)
    expect(saidWord(['the light'], 'light')).toBe(true)
    expect(saidWord(['light', 'lights'], 'right')).toBe(false)
  })
})

describe('right meaning, other word', () => {
  it('recognises a synonym but not a misspelled or unrelated word', () => {
    expect(synonymIn(['Large.'], 'big')).toBe('large')
    expect(synonymIn(['to purchase'], 'buy')).toBe('purchase')
    for (const x of ['lagre', 'small', 'bigg', '']) expect(synonymIn([x], 'big'), x).toBeUndefined()
    expect(synonymIn(['anything'], 'water')).toBeUndefined()
  })
})

describe('gems and rewards', () => {
  const study = (days: number, n: number) => {
    const p = emptyProgress()
    for (let i = 0; i < days; i++) p.days[`2026-02-${String(i + 1).padStart(2, '0')}`] = n
    return p
  }
  it('come from studying and can be spent once', () => {
    let p = study(2, 20)
    expect(gems(p)).toBe(28)
    const [ribbon] = ITEMS
    expect(buy(p, ribbon)).toBe(p)
    p = study(3, 20)
    p = buy(p, ribbon, NOW)
    expect([gems(p), worn(p)]).toEqual([12, [ribbon]])
    expect(buy(p, ribbon, NOW)).toBe(p)
    expect(worn(wear(p, ribbon))).toEqual([])
  })
  it('rewards are paid only when earned, and once', () => {
    const [three, seven] = BADGES
    const p = study(3, 1)
    expect(bestStreak(p)).toBe(3)
    const paid = claim(p, three, NOW)
    expect(gems(paid)).toBe(three.reward)
    expect(claim(paid, three, NOW)).toBe(paid)
    expect(claim(paid, seven, NOW)).toBe(paid)
  })
  it('survive saving and merging', () => {
    const p = answerSound(claim(study(3, 20), BADGES[0], NOW), 'r-l', true, NOW)
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p)
    const m = mergeProgress(p, buy(study(3, 20), ITEMS[0], NOW))
    expect(Object.keys(m.got).sort()).toEqual(['badge/streak3', 'item/ribbon'])
    expect(m.sounds).toEqual({ 'r-l': { ok: 1, no: 0 } })
  })
  it('can all be reached, with unique ids', () => {
    expect(new Set([...BADGES, ...ITEMS].map((x) => x.id)).size).toBe(BADGES.length + ITEMS.length)
  })
})

describe('league', () => {
  it('counts Monday to Sunday', () => {
    expect(weekDays('2026-01-11')).toEqual(weekDays('2026-01-05'))
    expect([weekDays('2026-01-11')[0], weekDays('2026-01-11')[6]]).toEqual(['2026-01-05', '2026-01-11'])
    expect(weekDays('2026-01-05', 1)[0]).toBe('2025-12-29')
  })
  it('ignores nonsense from strangers', () => {
    const keys = ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08']
    expect(weekPoints({ [keys[0]]: 1e9, [keys[1]]: 'x', [keys[2]]: -5, [keys[3]]: 7 }, keys)).toBe(307)
    expect(weekPoints(null, keys)).toBe(0)
  })
  it('puts people into the league that last week earned', () => {
    expect(standing({ '2025-12-30': 60, '2026-01-06': 9 }, '2026-01-07')).toEqual({ week: '2026-01-05', tier: 1, points: 9 })
  })
  it('fills the board with labelled computers that only ever gain points', () => {
    const at = (x: number) => board([{ nick: 'me', points: 5, me: true }], '2026-01-05', 0, x)
    expect(at(0.5)).toEqual(at(0.5))
    expect(at(0.5)).toHaveLength(10)
    expect(at(0.5).filter((x) => x.computer)).toHaveLength(9)
    for (const x of at(0.4)) expect(at(0.9).find((y) => y.nick === x.nick)!.points).toBeGreaterThanOrEqual(x.points)
  })
})

describe('long-term review', () => {
  it('goes up to a year', () => {
    let p = emptyProgress()
    let now = NOW
    const gaps = []
    p = answerWord(answerWord(p, 'water', true, 'spell', now), 'water', true, 'spell', now)
    for (let i = 0; i < 9; i++) {
      p = answerWord(p, 'water', true, 'spell', now)
      gaps.push(Math.round((p.words.water.due! - now) / DAY))
      now = p.words.water.due!
    }
    expect(gaps).toEqual([1, 3, 7, 14, 30, 90, 180, 365, 365])
    expect(parseProgress(p)!.words.water).toEqual(p.words.water)
  })
  it('grades the vocabulary by what is learned', () => {
    const p = emptyProgress()
    expect(vocabulary(p).grade).toBe(0)
    for (const u of UNITS.filter((x) => x.level === 1)) for (const w of u.words) p.words[w.en] = { level: 3, ok: 1, no: 0, last: 0 }
    expect(vocabulary(p).grade).toBe(1)
  })
})

describe('ways of studying', () => {
  const ALL = STUDY_MODES.map((m) => m.id).filter((m) => m !== 'say')
  const at = (level: number, more = {}) => ({ level, ok: 1, no: 0, last: 0, ...more })
  const many = <T,>(f: () => T) => Array.from({ length: 200 }, f)

  it('start new, missed and due words with the basics', () => {
    for (const w of [undefined, at(1, { miss: true }), at(2, { miss: true }), at(3, { due: 5 })])
      for (const plan of many(() => planFor(w, ALL, 10))) expect(['cards', 'choice']).toContain(plan[0])
  })
  it('skip the basics for a word that is recognised, and end with typing', () => {
    for (const plan of many(() => planFor(at(2), ALL, 10))) {
      expect(plan[0]).not.toBe('cards')
      expect(plan.some((m) => m === 'spell' || m === 'listen')).toBe(true)
    }
  })
  it('ask a learned word once, in another way than last time', () => {
    const plans = many(() => planFor(at(4, { due: 99, via: 'cloze' }), ALL, 10))
    expect(plans.every((p) => p.length === 1 && p[0] !== 'cloze')).toBe(true)
    expect(new Set(plans.flat()).size).toBeGreaterThan(4)
  })
  it('use only what was chosen, one or several', () => {
    expect(planFor(undefined, ['order'], 10)).toEqual(['order'])
    for (const plan of many(() => planFor(undefined, ['cards', 'spell'], 10))) expect(plan).toEqual(['cards', 'spell'])
    expect(planFor(undefined, ['match'], 10)).toEqual([])
  })
  it('go back to the basics after a mistake', () => {
    expect(afterMistake(['spell'], ['cards', 'spell'])).toEqual(['cards', 'spell'])
    expect(afterMistake(['spell'], ['spell'])).toEqual(['spell'])
    expect(afterMistake(['choice', 'spell'], ['cards', 'choice', 'spell'])).toEqual(['choice', 'spell'])
  })
  it('get harder step by step and stop at the top', () => {
    expect(harderKind('en-ko')).toBe('ko-en')
    expect(harderKind('cloze')).toBe('spell')
    let kind: ReturnType<typeof harderKind> = 'en-ko'
    for (let i = 0; i < 20 && kind; i++) kind = harderKind(kind)
    expect(kind).toBeUndefined()
  })
  it('are remembered and survive saving', () => {
    const p = setSettings(seeWord(emptyProgress(), 'hello', 1), { modes: ['cards', 'spell'] })
    const back = parseProgress(JSON.parse(JSON.stringify(setVia(p, 'hello', 'cards'))))!
    expect(back.settings.modes).toEqual(['cards', 'spell'])
    expect(back.words.hello.via).toBe('cards')
  })
})

describe('signing in with a record in the browser', () => {
  const words = (from: number, to: number) => WORDS.slice(from, to).reduce((p, w) => seeWord(p, w.en, 1), emptyProgress())
  it('10 in the account and 5 of them in the browser stay 10', () => {
    const [account, browser] = [words(0, 10), words(0, 5)]
    expect(compare(itemKeys(browser), itemKeys(account))).toEqual({ added: 0, same: 5 })
    expect(itemKeys(mergeProgress(browser, account)).size).toBe(10)
  })
  it('10 in the account and 35 in the browser become 35', () => {
    const [account, browser] = [words(0, 10), words(0, 35)]
    expect(compare(itemKeys(browser), itemKeys(account))).toEqual({ added: 25, same: 10 })
    expect(itemKeys(mergeProgress(browser, account)).size).toBe(35)
  })
})

describe('level of a question', () => {
  it('is known for words, sentences and lessons', () => {
    expect(levelOf(LEVELS[2].units[0].words[0].en).n).toBe(3)
    expect(levelOf('talk/meeting/0').n).toBe(4)
    expect(SENTENCES.every((s) => levelOf(s.en).school)).toBe(true)
    expect(levelOfLesson(LEVELS[1].lessons[0]).n).toBe(2)
  })
  it('random questions can leave out the easier levels', () => {
    const p = setSettings(emptyProgress(), { level: 3 })
    for (const s of randomSteps(p, 40, true)) expect('lesson' in s ? levelOfLesson(s.lesson).n : levelOf(s.word.en).n).toBe(3)
  })
})
