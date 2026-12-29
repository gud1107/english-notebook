import { LESSONS, type Lesson } from './grammar'
import { PATTERNS } from './patterns'
import { TALKS } from './talks'
import { CORE_UNITS, UNITS, type Unit } from './words'

export interface Level {
  n: number
  name: string
  /** Rough place on the international CEFR scale. */
  cefr: string
  /** Where the same vocabulary and grammar is taught in Korean schools, roughly. */
  school: string
  about: string
  /** "You are here if you can…" */
  can: string[]
  sample: [en: string, ko: string]
  units: Unit[]
  lessons: Lesson[]
}

export const LEVELS: Level[] = [
  {
    n: 1,
    name: '왕초보',
    cefr: 'A1 초반',
    school: '초등 3~5학년',
    about: '영어를 오래 쉬었거나 처음 시작하는 단계예요. 인사, 가족, 숫자, 음식처럼 매일 보는 단어를 배워요.',
    can: ['hello, water, book 같은 단어를 읽을 수 있어요', '"I am ..."으로 자기를 소개하고 싶어요', '문장을 만드는 건 아직 어려워요'],
    sample: ['I drink water every morning.', '저는 매일 아침 물을 마셔요.'],
    units: CORE_UNITS.filter((u) => u.level === 1),
    lessons: LESSONS.slice(0, 7),
  },
  {
    n: 2,
    name: '기초',
    cefr: 'A1',
    school: '초등 6학년~중1',
    about: '짧은 문장을 스스로 만들기 시작하는 단계예요. 날씨, 장소, 여행 단어와 과거·미래 표현을 배워요.',
    can: ['쉬운 문장을 읽고 뜻을 알 수 있어요', '"I like ..." 정도는 말할 수 있어요', '어제 한 일이나 내일 할 일은 말하기 어려워요'],
    sample: ['We climbed the mountain yesterday.', '우리는 어제 그 산에 올랐어요.'],
    units: CORE_UNITS.filter((u) => u.level === 2),
    lessons: LESSONS.slice(7, 15),
  },
  {
    n: 3,
    name: '초급',
    cefr: 'A2',
    school: '중2~중3',
    about: '일상 대화를 이어 가는 단계예요. 쇼핑, 병원, 직장, 길 찾기에서 쓰는 말과 이유를 덧붙이는 법을 배워요.',
    can: ['과거와 미래의 일을 말할 수 있어요', '가게나 식당에서 필요한 말을 할 수 있어요', '이유나 조건을 붙여 길게 말하기는 어려워요'],
    sample: ['She stayed home because she was sick.', '그녀는 아파서 집에 있었어요.'],
    units: CORE_UNITS.filter((u) => u.level === 3),
    lessons: LESSONS.slice(15, 21),
  },
  {
    n: 4,
    name: '중급',
    cefr: 'B1',
    school: '고1~고2',
    about: '의견과 이유를 자세히 말하는 단계예요. 업무, 뉴스, 환경 단어와 가정·추측 표현을 배워요.',
    can: ['익숙한 주제로 대화를 계속할 수 있어요', '두세 문장을 이어서 말할 수 있어요', '의견을 설득력 있게 말하거나 뉴스를 읽고 싶어요'],
    sample: ['We will leave unless he calls.', '그가 전화하지 않는 한 우리는 떠날 거예요.'],
    units: CORE_UNITS.filter((u) => u.level === 4),
    lessons: LESSONS.slice(21, 27),
  },
]

export const levelByNumber = (n: number) => LEVELS[n - 1] ?? LEVELS[0]

const WORD_LEVEL = new Map(UNITS.flatMap((u) => u.words.map((w) => [w.en, u.level] as const)))
/** Level of a word, or of a practice sentence ("pattern/…", "talk/…"). */
export function levelOf(id: string): Level {
  const [kind, name] = id.split('/')
  const n = WORD_LEVEL.get(id) ?? (kind === 'pattern' ? PATTERNS : kind === 'talk' ? TALKS : []).find((x) => x.id === name)?.level
  return levelByNumber(n ?? 1)
}
export const levelOfLesson = (lesson: Lesson) => LEVELS.find((l) => l.lessons.includes(lesson)) ?? LEVELS[0]
