// Study purposes. Plain JavaScript because the notification server reads this file as well.
import { UNITS } from './words.js'

/**
 * @typedef {object} Purpose
 * @property {string} id
 * @property {string} name
 * @property {string} about
 * @property {[en: string, ko: string]} sample
 * @property {string} from Where a learner should be before starting
 * @property {string[]} units Unit ids, easy ones first. A unit can serve several purposes.
 */

/** @type {Purpose[]} */
export const PURPOSES = [
  {
    id: 'daily',
    name: '생활영어',
    about: '집, 장보기, 약속, 가벼운 대화처럼 매일 쓰는 말을 배워요.',
    sample: ['Can you deliver it to my house?', '그걸 우리 집으로 배달해 줄 수 있나요?'],
    from: '왕초보도 바로 시작할 수 있어요',
    units: ['u01', 'u06', 'u08', 'daily1', 'daily2', 'u21', 'u22', 'u23', 'u24', 'u25', 'daily3', 'daily4', 'u35'],
  },
  {
    id: 'travel',
    name: '여행영어',
    about: '공항, 숙소, 식당, 관광지에서 바로 쓰는 말과 문제가 생겼을 때 필요한 말을 배워요.',
    sample: ['I would like an aisle seat.', '통로 쪽 좌석으로 주세요.'],
    from: '왕초보도 바로 시작할 수 있어요',
    units: ['u15', 'u16', 'travel1', 'travel2', 'travel3', 'u26', 'travel4', 'u37'],
  },
  {
    id: 'business',
    name: '비즈니스',
    about: '회의, 이메일, 발표, 협상에서 쓰는 말을 배워요.',
    sample: ['We need to discuss the plan.', '우리는 그 계획을 논의해야 해요.'],
    from: '레벨 3부터 추천해요',
    units: ['u28', 'business1', 'business2', 'u31', 'u32', 'business3', 'business4'],
  },
  {
    id: 'dev',
    name: 'IT 개발자',
    about: '백엔드 웹 개발자가 코드 리뷰, 스프린트 회의, 배포, 장애 보고, 업무 이메일에서 쓰는 비즈니스 영어를 배워요.',
    sample: ['Could you review my code?', '제 코드를 검토해 주시겠어요?'],
    from: '레벨 3부터 추천해요',
    units: ['dev1', 'dev4', 'dev5', 'business1', 'business2', 'dev2', 'dev3', 'dev6', 'dev7'],
  },
  {
    id: 'toeic',
    name: '토익',
    about: '채용, 사무실, 주문과 배송, 공지문처럼 토익에 자주 나오는 상황의 단어를 배워요.',
    sample: ['We will notify you by email.', '이메일로 통지해 드리겠습니다.'],
    from: '레벨 3부터 추천해요',
    units: ['u28', 'toeic1', 'toeic2', 'business2', 'u32', 'toeic3', 'toeic4', 'business3', 'u37'],
  },
  {
    id: 'toefl',
    name: '토플',
    about: '대학 생활과 과학·역사 강의, 학술 글을 읽고 들을 때 필요한 단어를 배워요.',
    sample: ['The results support our hypothesis.', '그 결과는 우리의 가설을 뒷받침해요.'],
    from: '레벨 4부터 추천해요',
    units: ['toefl1', 'u33', 'u34', 'u38', 'toefl2', 'toefl3', 'toefl4', 'school3', 'u39'],
  },
  {
    id: 'school',
    name: '수능·내신',
    about: '학교생활 단어와, 긴 글에서 원인과 결과, 흐름을 잡아 주는 단어를 배워요.',
    sample: ['Stress can affect your health.', '스트레스는 건강에 영향을 줄 수 있어요.'],
    from: '레벨 2부터 추천해요',
    units: ['school1', 'u27', 'u35', 'school2', 'school3', 'school4', 'u38', 'u39', 'u40'],
  },
]

const unitsById = new Map(UNITS.map((u) => [u.id, u]))

/** @param {Purpose} purpose */
export const unitsOf = (purpose) => purpose.units.map((id) => /** @type {import('./words.js').Unit} */ (unitsById.get(id)))

/** Keeps only purposes that exist. The input may come from storage. @param {unknown} ids */
export const validPurposes = (ids) => (Array.isArray(ids) ? PURPOSES.filter((p) => ids.includes(p.id)) : [])

/**
 * Units for the chosen purposes in study order: from the learner's level upwards, easier ones last.
 * Several purposes take turns, so that none has to wait until another one is finished.
 * @param {unknown} ids @param {number} level
 */
export function purposeUnits(ids, level) {
  const lists = validPurposes(ids).map((purpose) => {
    const units = unitsOf(purpose).sort((a, b) => a.level - b.level)
    return [...units.filter((u) => u.level >= level), ...units.filter((u) => u.level < level)]
  })
  const longest = Math.max(0, ...lists.map((l) => l.length))
  return [...new Set(Array.from({ length: longest }, (_, i) => lists.flatMap((l) => l.slice(i, i + 1))).flat())]
}
