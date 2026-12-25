import { lessonById } from './data/grammar'
import { unitById, WORD_BY_ID } from './data/words'
import { useRoute } from './lib/router'
import { useSaveFailed } from './lib/store'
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
import { Review, ReviewSession } from './pages/Review'
import { SentenceSession, SpellSession, TestSession } from './pages/Sessions'
import { UnitPage } from './pages/UnitPage'

const TABS = [
  { href: '#/', key: '', label: '단어' },
  { href: '#/grammar', key: 'grammar', label: '문법' },
  { href: '#/review', key: 'review', label: '복습' },
  { href: '#/record', key: 'record', label: '내 기록' },
]

const MODES = {
  learn: Learn,
  cards: Cards,
  spell: SpellSession,
  sentence: SentenceSession,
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
              {t.label}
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
