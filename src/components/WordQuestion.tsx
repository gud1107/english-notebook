import { useEffect, useMemo, useState } from 'react'
import type { Word } from '../data/words'
import { react } from '../lib/fx'
import { answerSentence, answerWord } from '../lib/progress'
import { choicesFor, splitExample } from '../lib/quiz'
import { canSpeak, speak, useSpeakAfter } from '../lib/speech'
import { getProgress, update } from '../lib/store'
import { Bookmark } from './Bookmark'
import { Choice } from './Choice'
import { Feedback } from './Feedback'
import { SentenceBuilder } from './SentenceBuilder'
import { SpeakInput } from './SpeakInput'
import { CopyPractice, SpellInput } from './SpellInput'
import { NextButton, Ruled, Speaker } from './ui'

export type Kind = 'en-ko' | 'ko-en' | 'cloze' | 'spell' | 'listen' | 'order' | 'hear' | 'speak'

/** Recognise it, then recall it, then spell it. */
export const kindForLevel = (level: number): Kind => (level === 0 ? 'en-ko' : level === 1 ? 'ko-en' : 'spell')

const ASK: Record<Kind, string> = {
  'en-ko': '무슨 뜻일까요?',
  'ko-en': '영어로 뭐라고 할까요?',
  cloze: '빈칸에 들어갈 단어는?',
  spell: '영어로 써 보세요',
  listen: '듣고 받아써 보세요',
  order: '영어 문장을 만들어 보세요',
  hear: '듣고 문장을 만들어 보세요',
  speak: '소리 내어 읽어 보세요',
}

/**
 * One question about one word. The answer is saved the moment it is given,
 * so closing the page never loses work. Remount with a new `key` per question.
 */
export function WordQuestion({ word, kind: asked, pool, copy, retry, onNext }: {
  word: Word
  kind: Kind
  pool: readonly Word[]
  /** Ask to copy the right spelling after a mistake. */
  copy?: boolean
  /** Asked again right after a mistake. */
  retry?: boolean
  onNext: (ok: boolean, again?: boolean) => void
}) {
  // Without a voice there is nothing to hear, so show the Korean sentence instead.
  const kind = asked === 'hear' && !canSpeak ? 'order' : asked
  const builds = kind === 'order' || kind === 'hear'
  const [ok, setOk] = useState<boolean | null>(null)
  const [combo, setCombo] = useState(0)
  const options = useMemo(
    () => choicesFor(word, pool).map((w) => ({ key: w.en, label: kind === 'en-ko' ? w.ko : w.en })),
    [word, pool, kind],
  )
  const [before, blank, after] = splitExample(word)
  const typed = kind === 'spell' || kind === 'listen'

  useEffect(() => {
    if (kind === 'hear') speak(word.ex)
    else if (kind === 'listen' || (kind === 'en-ko' && getProgress().settings.sound)) speak(word.en)
  }, [word, kind])

  const onAnswer = (right: boolean) => {
    setOk(right)
    setCombo(react(right))
    const now = Date.now()
    update((p) =>
      builds || kind === 'speak'
        ? answerSentence(p, word.en, right, now, retry)
        : answerWord(p, word.en, right, typed ? 'spell' : 'choice', now, retry),
    )
  }
  useSpeakAfter(ok !== null && kind !== 'speak', builds || kind === 'cloze' ? word.ex : word.en)

  return (
    <section className="question">
      <h2 className="ask">
        {ASK[kind]}
        {retry && <span className="chip">다시 풀기</span>}
      </h2>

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
      {kind === 'hear' && (
        <div className="prompt">
          <Speaker text={word.ex} big />
          {ok !== null && <p className="meaning small">{word.exKo}</p>}
        </div>
      )}

      {typed ? (
        <SpellInput answer={word.en} alt={word.alt} onAnswer={onAnswer} />
      ) : kind === 'speak' ? (
        <>
          <SpeakInput sentence={word.ex} onDone={() => onAnswer(true)} onSkip={() => onNext(false, false)} />
          <p className="sub center">{word.exKo}</p>
        </>
      ) : builds ? (
        <SentenceBuilder sentence={word.ex} onAnswer={onAnswer} />
      ) : (
        <Choice options={options} answer={word.en} lang={kind === 'en-ko' ? 'ko' : 'en'} onAnswer={onAnswer} />
      )}

      {ok !== null && (
        <Feedback
          ok={ok}
          combo={combo}
          retry={retry}
          action={
            !ok && typed && copy ? (
              <CopyPractice answer={word.en} onDone={() => onNext(false)} />
            ) : (
              <NextButton onClick={() => onNext(ok)} />
            )
          }
        >
          {!builds && kind !== 'cloze' && kind !== 'speak' && (
            <p className="example">
              <span lang="en">{word.ex}</span>
              <span className="sub">{word.exKo}</span>
            </p>
          )}
          <Bookmark word={word.en} label />
        </Feedback>
      )}
    </section>
  )
}
