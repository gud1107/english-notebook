import { useEffect, useMemo, useState } from 'react'
import type { Word } from '../data/words'
import { answerSentence, answerWord } from '../lib/progress'
import { choicesFor, splitExample } from '../lib/quiz'
import { speak } from '../lib/speech'
import { getProgress, update } from '../lib/store'
import { Choice } from './Choice'
import { SentenceBuilder } from './SentenceBuilder'
import { CopyPractice, SpellInput } from './SpellInput'
import { NextButton, Ruled, Speaker } from './ui'

export type Kind = 'en-ko' | 'ko-en' | 'cloze' | 'spell' | 'listen' | 'order'

const ASK: Record<Kind, string> = {
  'en-ko': '무슨 뜻일까요?',
  'ko-en': '영어로 뭐라고 할까요?',
  cloze: '빈칸에 들어갈 단어는?',
  spell: '영어로 써 보세요',
  listen: '듣고 받아써 보세요',
  order: '영어 문장을 만들어 보세요',
}

/**
 * One question about one word. The answer is saved the moment it is given,
 * so closing the page never loses work. Remount with a new `key` per question.
 */
export function WordQuestion({ word, kind, pool, copy, onNext }: {
  word: Word
  kind: Kind
  pool: readonly Word[]
  /** Ask to copy the right spelling after a mistake. */
  copy?: boolean
  onNext: (ok: boolean) => void
}) {
  const [ok, setOk] = useState<boolean | null>(null)
  const options = useMemo(
    () => choicesFor(word, pool).map((w) => ({ key: w.en, label: kind === 'en-ko' ? w.ko : w.en })),
    [word, pool, kind],
  )
  const [before, blank, after] = splitExample(word)
  const typed = kind === 'spell' || kind === 'listen'

  useEffect(() => {
    if (kind === 'listen' || (kind === 'en-ko' && getProgress().settings.sound)) speak(word.en)
  }, [word, kind])

  const onAnswer = (right: boolean) => {
    setOk(right)
    update((p) => (kind === 'order' ? answerSentence(p, word.en, right) : answerWord(p, word.en, right, typed ? 'spell' : 'choice')))
    if (getProgress().settings.sound) speak(kind === 'order' || kind === 'cloze' ? word.ex : word.en)
  }

  return (
    <section className="question">
      <h2 className="ask">{ASK[kind]}</h2>

      {kind === 'en-ko' && (
        <div className="prompt">
          <Ruled className="center">{word.en}</Ruled>
          <Speaker text={word.en} />
        </div>
      )}
      {kind === 'listen' && (
        <div className="prompt">
          <Speaker text={word.en} big />
          <p className="meaning small">{word.ko}</p>
        </div>
      )}
      {(kind === 'ko-en' || kind === 'spell') && <p className="meaning">{word.ko}</p>}
      {kind === 'cloze' && (
        <div className="prompt column">
          <p className="sentence" lang="en">
            {before}
            <span className={ok === null ? 'gap' : 'gap filled'}>{ok === null ? '\u00a0' : blank}</span>
            {after}
          </p>
          <p className="sub">{word.exKo}</p>
        </div>
      )}
      {kind === 'order' && <p className="meaning sentence-ko">{word.exKo}</p>}

      {typed ? (
        <SpellInput answer={word.en} alt={word.alt} onAnswer={onAnswer} />
      ) : kind === 'order' ? (
        <SentenceBuilder sentence={word.ex} onAnswer={onAnswer} />
      ) : (
        <Choice options={options} answer={word.en} lang={kind === 'en-ko' ? 'ko' : 'en'} onAnswer={onAnswer} />
      )}

      {ok !== null && (
        <div className="feedback">
          <div role="status">
            <p className={ok ? 'verdict good' : 'verdict bad'}>{ok ? '맞았어요!' : '아쉬워요. 정답을 확인해 보세요.'}</p>
            {kind !== 'order' && kind !== 'cloze' && (
              <p className="example">
                <span lang="en">{word.ex}</span>
                <span className="sub">{word.exKo}</span>
              </p>
            )}
          </div>
          {!ok && typed && copy ? (
            <CopyPractice answer={word.en} onDone={() => onNext(false)} />
          ) : (
            <NextButton onClick={() => onNext(ok)} />
          )}
        </div>
      )}
    </section>
  )
}
