import type { Lesson } from './grammar'
import { PATTERNS } from './patterns'
import { PURPOSES, validPurposes, type Purpose } from './purposes'
import { TALKS, type Talk } from './talks'
import { UNITS, type Unit, type Word } from './words'

/** Where in real life something helps. Shown next to every question. */
export interface Use {
  text: string
  purposes: Purpose[]
}

/**
 * One line per unit, ending in "~할 때". It is on screen while the question is open,
 * so it must not contain the meaning of a word in that unit. The tests check this.
 */
export const UNIT_USES: Record<string, string> = {
  u01: '처음 만난 사람에게 말을 걸거나 헤어질 때, 감사와 사과를 전할 때',
  u02: '집안 식구를 소개하거나 누구 이야기인지 말할 때',
  u03: '개수, 나이, 전화번호, 가격을 말하거나 알아들을 때',
  u04: '약속 시간을 잡거나 언제 있었던 일인지 말할 때',
  u05: '약속 날짜를 정하거나 쉬는 계획을 이야기할 때',
  u06: '카페나 식당에서 주문하고 장을 볼 때',
  u07: '사는 곳을 설명하거나 숙소에서 필요한 것을 말할 때',
  u08: '잃어버린 물건을 설명하거나 가게에서 물건을 찾을 때',
  u09: '하루 동안 한 일과 하고 싶은 일을 짧게 말할 때',
  u10: '부탁을 하거나 평소에 무엇을 하는지 말할 때',
  u11: '도움을 청하거나 가게 영업시간을 물어볼 때',
  u12: '물건을 고르면서 크기나 상태를 설명할 때',
  u13: '기분을 말하거나 물건과 일이 어떤지 평가할 때',
  u14: '옷이나 가방을 고르며 원하는 것을 콕 집어 말할 때',
  u15: '길을 묻거나 지금 어디에 있는지 알려 줄 때',
  u16: '낯선 도시에서 이동하거나 숙소를 찾아갈 때',
  u17: '가볍게 대화를 시작하거나 나들이 계획을 세울 때',
  u18: '아픈 곳을 말하거나 병원에서 설명을 들을 때',
  u19: '반려동물 이야기를 하거나 동물원, 농장에 갔을 때',
  u20: '모르는 것을 물어보거나 위치를 알려 줄 때',
  u21: '하루를 어떻게 보내는지 이야기하거나 밥 약속을 잡을 때',
  u22: '가게에서 값을 묻고 계산하거나 물건을 바꿀 때',
  u23: '지금 기분을 전하거나 어떤 사람인지 설명할 때',
  u24: '병원에서 증상을 설명하거나 몸이 안 좋다고 말할 때',
  u25: '집안일을 나누거나 조리법을 보고 따라 할 때',
  u26: '길을 물어 찾아가거나 택시, 비행기를 탈 때',
  u27: '수업을 듣거나 모르는 것을 다시 물어볼 때',
  u28: '하는 일을 소개하거나 직장에서 업무 이야기를 할 때',
  u29: '여가를 어떻게 보내는지 말하며 친해질 때',
  u30: '얼마나 자주 하는지, 무엇이 더 필요한지 자세히 말할 때',
  u31: '토론이나 회의에서 내 생각을 밝히고 상대의 말에 답할 때',
  u32: '업무 메일을 주고받거나 일이 어떻게 되어 가는지 상의할 때',
  u33: '영어 뉴스를 보거나 세상 돌아가는 이야기를 할 때',
  u34: '자연 다큐멘터리나 기사를 보고 이야기할 때',
  u35: '친구나 동료와 다투고 화해하거나 고민을 나눌 때',
  u36: '휴대폰과 컴퓨터를 쓰거나 기술 문제를 설명할 때',
  u37: '항공권이나 숙소에 문제가 생겨 직원에게 말할 때',
  u38: '어떻게 답을 찾았는지 설명하거나 학습에 관한 글을 읽을 때',
  u39: '상황이나 물건이 어떤지 정확하게 묘사할 때',
  u40: '글을 쓰거나 길게 말하면서 문장을 매끄럽게 이을 때',
  daily1: '친구와 약속을 잡거나 소식을 주고받을 때',
  daily2: '마트에서 장을 보거나 먹고 싶은 것을 말할 때',
  daily3: '집을 구하거나 옆집, 관리실과 이야기할 때',
  daily4: '상대의 말에 자연스럽게 맞장구칠 때',
  travel1: '공항에서 체크인하고 기내에서 승무원과 이야기할 때',
  travel2: '호텔에 체크인하거나 방에 필요한 것을 부탁할 때',
  travel3: '식당에서 음식을 고르고 못 먹는 것을 알릴 때',
  travel4: '관광지를 둘러보거나 가는 길을 물어볼 때',
  business1: '회의를 준비하고 여러 사람 앞에서 설명할 때',
  business2: '거래처나 동료에게 이메일을 쓸 때',
  business3: '거래 조건을 맞추고 가격을 의논할 때',
  business4: '사업 계획을 세우고 성과를 보고할 때',
  toeic1: '채용 공고를 읽거나 입사 지원을 할 때',
  toeic2: '사무실 공지를 읽거나 고장 신고를 할 때',
  toeic3: '주문, 배송, 반품에 관한 문서를 읽을 때',
  toeic4: '회사 공지문이나 계약 안내를 읽을 때',
  toefl1: '유학을 준비하거나 대학 생활에 관한 대화를 들을 때',
  toefl2: '과학 수업을 영어로 듣거나 과학 지문을 읽을 때',
  toefl3: '역사 수업을 영어로 듣거나 역사 지문을 읽을 때',
  toefl4: '논문이나 학술 글을 읽고 에세이를 쓸 때',
  school1: '학교생활을 이야기하거나 내신 대화문을 읽을 때',
  school2: '자기소개서를 쓰거나 성장 이야기를 담은 지문을 읽을 때',
  school3: '무엇 때문에 어떤 일이 생겼는지 따지는 지문을 읽을 때',
  school4: '긴 지문에서 앞뒤 내용이 어떻게 이어지는지 잡을 때',
  dev1: '팀 동료에게 만들고 있는 서비스를 설명할 때',
  dev2: 'API 문서를 읽거나 연동 방식을 의논할 때',
  dev3: '새 버전을 내보내고 서비스를 운영할 때',
  dev4: '코드 리뷰를 주고받거나 바꾼 내용을 설명할 때',
  dev5: '개발팀 회의에서 맡은 일과 일정을 공유할 때',
  dev6: '서비스에 문제가 생겨 상황을 알리고 처리 과정을 보고할 때',
  dev7: '보안 점검 결과나 느린 서비스의 개선 방법을 의논할 때',
}

/** One line per grammar lesson. */
export const LESSON_USES: Record<string, string> = {
  g01: '이름, 직업, 기분을 소개할 때',
  g02: '사실이 아니라고 바로잡거나 상대의 상태를 물어볼 때',
  g03: '누구의 물건인지, 누구에게 한 일인지 말할 때',
  g04: '물건을 주문하거나 몇 개인지 말할 때',
  g05: '가족이나 친구가 평소에 하는 일을 소개할 때',
  g06: '싫다고 거절하거나 상대의 취향과 습관을 물어볼 때',
  g07: '전화나 메시지로 지금 뭐 하는지 말할 때',
  g08: '어제 어디에 있었고 기분이 어땠는지 말할 때',
  g09: '주말이나 여행에서 한 일을 이야기할 때',
  g10: '약속을 잡거나 앞으로의 계획을 말할 때',
  g11: '부탁하거나 조언하고, 꼭 해야 할 일을 알릴 때',
  g12: '약속 시간과 장소를 정확히 알려 줄 때',
  g13: '근처에 무엇이 있는지 알려 주거나 물어볼 때',
  g14: '길, 시간, 이름처럼 필요한 정보를 물어볼 때',
  g15: '물건을 비교해서 고르거나 가장 좋은 것을 추천할 때',
  g16: '가 본 곳과 해 본 일을 묻고 답하거나 면접에서 경력을 말할 때',
  g17: '하고 싶은 일, 좋아하는 일, 그만둔 일을 말할 때',
  g18: '장을 보거나 요리하면서 양을 말할 때',
  g19: '조건을 붙여 약속하거나 주의를 줄 때',
  g20: '늦은 이유를 설명하거나 의견에 근거를 댈 때',
  g21: '어떻게 해 달라고 부탁하거나 솜씨를 칭찬할 때',
  g22: '도난 신고를 하거나 안내문, 뉴스를 읽을 때',
  g23: '이름이 생각나지 않는 사람이나 물건을 설명할 때',
  g24: '조심스럽게 조언하거나 만약의 일을 상상할 때',
  g25: '사고 당시 상황을 설명하거나 옛날이야기를 할 때',
  g26: '모르는 사람에게 길이나 정보를 공손하게 물어볼 때',
  g27: '확실하지 않은 일을 짐작해서 말할 때',
}

/** One line per sentence pattern. */
export const PATTERN_USES: Record<string, string> = {
  'can-i-have': '식당, 카페, 가게에서 원하는 것을 달라고 할 때',
  'i-want-to': '하고 싶은 일을 편하게 말할 때',
  'where-is': '낯선 곳에서 화장실이나 정류장을 찾을 때',
  'do-you-have': '가게에 찾는 물건이 있는지 물어볼 때',
  'how-much-is': '물건값이나 요금을 물어볼 때',
  'i-like': '취미와 취향을 이야기하며 친해질 때',
  'would-like-to': '호텔, 식당, 전화 예약에서 공손하게 요청할 때',
  'can-you': '다른 사람에게 도움을 부탁할 때',
  'have-to': '할 일을 말하거나 자리를 먼저 떠야 할 때',
  'going-to': '주말이나 휴가 계획을 이야기할 때',
  'how-about': '만날 시간이나 메뉴를 제안할 때',
  'what-time': '영업시간, 출발 시간, 시작 시간을 물어볼 때',
  'i-think': '대화나 회의에서 의견을 부드럽게 말할 때',
  'have-you-ever': '상대의 경험을 물으며 대화를 이어 갈 때',
  'used-to': '어릴 때나 예전 습관을 이야기할 때',
  'it-takes': '가는 데 걸리는 시간이나 작업 시간을 알려 줄 때',
  'looking-for': '가게에서 찾는 물건을 직원에게 말할 때',
  'do-you-mind': '창문을 열거나 옆자리에 앉기 전에 허락을 구할 때',
  'wondering-if': '어려운 부탁을 하거나 정중한 이메일을 쓸 때',
  'looking-forward': '이메일을 마무리하거나 만남을 기대한다고 말할 때',
  'depends-on': '상황에 따라 답이 달라진다고 설명할 때',
  'would-rather': '두 가지 중 더 내키는 쪽을 말할 때',
  'no-need-to': '상대를 안심시키거나 부담을 덜어 줄 때',
  'should-have': '지난 일을 아쉬워하거나 실수를 인정할 때',
}

/** One line per conversation. */
export const TALK_USES: Record<string, string> = {
  cafe: '해외 카페에서 음료를 주문하고 계산할 때',
  smalltalk: '이웃이나 새로 만난 사람과 가볍게 이야기할 때',
  hotel: '해외 호텔에 도착해 방을 안내받을 때',
  airport: '다른 나라 공항에서 입국 심사를 받을 때',
  doctor: '해외에서 아파서 병원에 갔을 때',
  refund: '산 물건에 문제가 있어 돈을 돌려받을 때',
  meeting: '영어 회의에서 의견을 내고 동의하거나 반대할 때',
  standup: '외국인 동료와 매일 진행 상황을 나눌 때',
  incident: '해외 지사에 서비스 문제를 급히 알릴 때',
  interview: '외국계 회사나 해외 학교 면접을 볼 때',
}

/** By word, and by "pattern/<id>" or "talk/<id>" for practice sentences. */
const byId = new Map<string, Use>([
  ...UNITS.flatMap((u) => u.words.map((w): [string, Use] => [w.en, unitUse(u)])),
  ...PATTERNS.map((p): [string, Use] => [`pattern/${p.id}`, { text: PATTERN_USES[p.id], purposes: [] }]),
  ...TALKS.map((t): [string, Use] => [`talk/${t.id}`, talkUse(t)]),
])

export function unitUse(unit: Unit): Use {
  return { text: UNIT_USES[unit.id], purposes: PURPOSES.filter((p) => p.units.includes(unit.id)) }
}

export function talkUse(talk: Talk): Use {
  return { text: TALK_USES[talk.id], purposes: validPurposes(talk.purposes) }
}

export const lessonUse = (lesson: Lesson): Use => ({ text: LESSON_USES[lesson.id], purposes: [] })

/** Works for words and for practice sentences. */
export const wordUse = (word: Word): Use | undefined => byId.get(word.en.replace(/^((?:pattern|talk)\/.+)\/\d+$/, '$1'))

export const SOUND_USE: Use = { text: '주문하거나 길을 물을 때 다른 단어로 잘못 들리지 않게 하고 싶을 때', purposes: [] }
