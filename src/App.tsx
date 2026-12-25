import { lessonById } from './data/grammar'
import { unitById, WORD_BY_ID } from './data/words'
import { useRoute } from './lib/router'
import { retryCount } from './lib/progress'
import { useProgress, useSaveFailed } from './lib/store'
import { useAccount } from './lib/sync'
import { Account } from './pages/Account'
import { Alarms } from './pages/Alarms'
import { Cards } from './pages/Cards'
import { GrammarList, GrammarQuiz, LessonPage } from './pages/Grammar'
import { Home } from './pages/Home'
import { Learn } from './pages/Learn'
import { LevelCheck, Levels } from './pages/Levels'
import { Match } from './pages/Match'
import { Purposes } from './pages/Purposes'
import { NotifiedQuiz, Routine } from './pages/Quiz'
import { Record } from './pages/Record'
import { Review, ReviewSession, SavedSession } from './pages/Review'
import { HearSession, SentenceSession, SpeakSession, SpellSession, TestSession } from './pages/Sessions'
import { UnitPage } from './pages/UnitPage'

const TABS = [
  { href: '#/', key: '', label: '단어', icon: 'M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500V20' },
  { href: '#/grammar', key: 'grammar', label: '문법', icon: 'm5 19 1-4L16.500 4.500l3 3L9 18l-4 1ZM14 7l3 3M13 19.500h6.500' },
  { href: '#/review', key: 'review', label: '복습', icon: 'm12 3.500 2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.800l-5.300 2.900 1.100-5.900-4.300-4.100 5.900-.8L12 3.500Z' },
  { href: '#/record', key: 'record', label: '내 기록', icon: 'M5 6h14v14H5zM5 10.500h14M9 3.500V7M15 3.500V7M9 15l2 2 4-4' },
]

const MODES = {
  learn: Learn,
  cards: Cards,
  spell: SpellSession,
  sentence: SentenceSession,
  hear: HearSession,
  speak: SpeakSession,
  match: Match,
  test: TestSession,
}

/** Full-screen study screens without the tab bar. */
function studyScreen([page, id, mode]: string[]) {
  if (page === 'unit' && mode && Object.hasOwn(MODES, mode)) {
    const unit = unitById(id)
    const Screen = MODES[mode as keyof typeof MODES]
    if (unit) return <Screen key={`${id}/${mode}`} unit={unit} />
  }
  if (page === 'grammar' && mode === 'quiz') {
    const lesson = lessonById(id)
    if (lesson) return <GrammarQuiz key={id} lesson={lesson} />
  }
  if (page === 'review' && id === 'go') return <ReviewSession />
  if (page === 'review' && id === 'saved') return <SavedSession />
  const asked = page === 'quiz' && WORD_BY_ID.get(id)
  if (asked) return <NotifiedQuiz key={id} word={asked} />
  if (page === 'routine') return <Routine />
  if (page === 'levels' && id === 'check') return <LevelCheck />
  return null
}

function tabScreen([page, id]: string[]) {
  const unit = page === 'unit' && unitById(id)
  if (unit) return <UnitPage unit={unit} />
  const lesson = page === 'grammar' && id && lessonById(id)
  if (lesson) return <LessonPage lesson={lesson} />
  if (page === 'grammar') return <GrammarList />
  if (page === 'review') return <Review />
  if (page === 'record') return <Record />
  if (page === 'levels') return <Levels />
  if (page === 'purposes') return <Purposes />
  if (page === 'alarms') return <Alarms />
  if (page === 'account') return <Account />
  return <Home />
}

export function App() {
  const route = useRoute()
  const saveFailed = useSaveFailed()
  const { meta } = useAccount()
  const retry = retryCount(useProgress())
  const warning = saveFailed && (
    <p className="save-warning" role="alert">
      이 브라우저에 진도를 저장하지 못하고 있어요. 시크릿 모드라면 일반 창에서 열어 주세요.
    </p>
  )

  const study = studyScreen(route)
  if (study)
    return (
      <>
        {warning}
        {study}
      </>
    )

  const tab = ['unit', 'levels', 'purposes'].includes(route[0]) ? '' : (route[0] ?? '')
  return (
    <>
      {warning}
      <header className="top">
        <a className="brand" href="#/">
          영어 연습장
        </a>
        <nav className="tabs" aria-label="주요 메뉴">
          {TABS.map((t) => (
            <a key={t.key} href={t.href} aria-current={t.key === tab ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={t.icon} />
              </svg>
              {t.label}
              {t.key === 'review' && retry > 0 && (
                <span className="badge">
                  {retry > 99 ? '99+' : retry}
                  <span className="sr-only">개 다시 연습하기</span>
                </span>
              )}
            </a>
          ))}
        </nav>
        <a className="bell" href="#/alarms" aria-label="알림" aria-current={tab === 'alarms' ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15L6 16.500ZM10 20.500h4"
              fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round"
            />
          </svg>
        </a>
        <a className="who" href="#/account" aria-current={tab === 'account' ? 'page' : undefined}>
          {meta ? meta.name : '로그인'}
        </a>
      </header>
      <main className="page">{tabScreen(route)}</main>
    </>
  )
}
