export interface GrammarQ {
  /** Sentence with exactly one ___ blank. */
  q: string
  ko: string
  a: string
  why: string
  /** Present = multiple choice, absent = type the answer. */
  options?: string[]
  /** Shown next to typed questions so that only one answer fits. */
  hint?: string
  /** Other answers that are also correct English in this blank. */
  alt?: string[]
}

export interface Lesson {
  id: string
  title: string
  summary: string
  points: string[]
  examples: [en: string, ko: string][]
  /** Common mistake: wrong → right */
  mistake: [wrong: string, right: string]
  questions: GrammarQ[]
}

/** Multiple choice. The first option is the answer; options are shuffled on screen. */
const c = (q: string, ko: string, options: [string, string, string], why: string): GrammarQ => ({
  q, ko, a: options[0], options, why,
})
/** Typed answer. */
const t = (q: string, ko: string, a: string, hint: string, why: string, alt?: string[]): GrammarQ => ({
  q, ko, a, hint, why, alt,
})

export const LESSONS: Lesson[] = [
  {
    id: 'g01',
    title: 'am, is, are',
    summary: '"~이다, ~하다"를 말할 때 쓰는 be동사. 누가 주인공인지에 따라 모양이 바뀌어요.',
    points: ['I 다음에는 am', 'he, she, it과 한 사람·한 물건 다음에는 is', 'you, we, they와 여럿 다음에는 are'],
    examples: [['I am happy.', '저는 행복해요.'], ['She is a doctor.', '그녀는 의사예요.'], ['They are students.', '그들은 학생이에요.']],
    mistake: ['I is happy.', 'I am happy.'],
    questions: [
      c('I ___ a student.', '저는 학생이에요.', ['am', 'is', 'are'], 'I의 짝은 항상 am이에요.'),
      c('She ___ my sister.', '그녀는 제 여동생이에요.', ['is', 'am', 'are'], 'she는 한 사람이라 is를 써요.'),
      c('They ___ my friends.', '그들은 제 친구들이에요.', ['are', 'is', 'am'], 'they는 여러 명이라 are를 써요.'),
      c('We ___ very happy.', '우리는 아주 행복해요.', ['are', 'is', 'am'], 'we는 여러 명이라 are를 써요.'),
      c('This book ___ interesting.', '이 책은 재미있어요.', ['is', 'are', 'am'], 'this book은 한 권이라 is를 써요.'),
      c('You ___ a good cook.', '당신은 요리를 잘하네요.', ['are', 'is', 'am'], 'you는 한 사람이어도 are를 써요.'),
      t('He ___ my teacher.', '그는 제 선생님이에요.', 'is', 'am / is / are 중 하나', 'he는 한 사람이라 is를 써요.'),
      t('My parents ___ at home.', '저희 부모님은 집에 계세요.', 'are', 'am / is / are 중 하나', 'parents는 두 분이라 are를 써요.'),
    ],
  },
  {
    id: 'g02',
    title: 'be동사로 아니라고 말하기, 질문하기',
    summary: '아닐 때는 be동사 뒤에 not을 붙이고, 물어볼 때는 be동사를 맨 앞으로 보내요.',
    points: ['부정: am not / is not (isn\'t) / are not (aren\'t)', '질문: Am I...? / Is he...? / Are you...?'],
    examples: [['I am not tired.', '저는 피곤하지 않아요.'], ['He isn\'t busy.', '그는 바쁘지 않아요.'], ['Are you ready?', '준비됐어요?']],
    mistake: ['You are ready?', 'Are you ready?'],
    questions: [
      c('I am ___ hungry.', '저는 배고프지 않아요.', ['not', 'no', "don't"], 'be동사 뒤에 not을 붙이면 "~가 아니다"가 돼요.'),
      c('She ___ a doctor.', '그녀는 의사가 아니에요.', ["isn't", "aren't", "don't"], 'she에는 is를 쓰니까 is not, 줄여서 isn\'t예요.'),
      c('___ you tired?', '피곤해요?', ['Are', 'Is', 'Do'], 'you의 be동사 are를 맨 앞으로 보내요.'),
      c('___ he your brother?', '그가 당신의 형이에요?', ['Is', 'Are', 'Does'], 'he의 be동사 is를 맨 앞으로 보내요.'),
      c('They ___ at school.', '그들은 학교에 있지 않아요.', ["aren't", "isn't", "doesn't"], 'they에는 are를 쓰니까 are not, 줄여서 aren\'t예요.'),
      c('___ this your bag?', '이거 당신 가방이에요?', ['Is', 'Are', 'Do'], 'this는 하나를 가리키므로 is를 써요.'),
      t('We are ___ late.', '우리는 늦지 않았어요.', 'not', '"아니다"를 만드는 세 글자', 'be동사 뒤에 not을 붙여요.'),
      t('___ they your children?', '그들이 당신의 아이들이에요?', 'Are', 'Am / Is / Are 중 하나', 'they의 be동사 are를 맨 앞으로 보내요.'),
    ],
  },
  {
    id: 'g03',
    title: 'I, my, me',
    summary: '같은 "나"라도 문장에서 맡은 자리에 따라 모양이 달라져요.',
    points: ['주어(누가): I, you, he, she, we, they', '누구의: my, your, his, her, our, their', '누구를: me, you, him, her, us, them'],
    examples: [['I like him.', '저는 그를 좋아해요.'], ['This is her bag.', '이것은 그녀의 가방이에요.'], ['They know us.', '그들은 우리를 알아요.']],
    mistake: ['Me like coffee.', 'I like coffee.'],
    questions: [
      c('This is ___ phone.', '이것은 제 전화기예요.', ['my', 'I', 'me'], '"나의"는 my예요.'),
      c('I know ___.', '저는 그를 알아요.', ['him', 'he', 'she'], '동사 뒤 "그를"은 him이에요.'),
      c('___ is my teacher.', '그녀는 제 선생님이에요.', ['She', 'Her', 'Him'], '문장의 주인공 자리에는 she를 써요.'),
      c('This is ___ house.', '이것은 우리 집이에요.', ['our', 'we', 'us'], '"우리의"는 our예요.'),
      c('Please help ___.', '저를 도와주세요.', ['me', 'I', 'my'], '동사 뒤 "나를"은 me예요.'),
      c('What is ___ name?', '그녀의 이름은 뭐예요?', ['her', 'she', 'he'], '"그녀의"는 her예요.'),
      t('I love ___.', '저는 그들을 사랑해요.', 'them', '"그들을" (they의 변화형)', '동사 뒤 "그들을"은 them이에요.'),
      t('___ car is red.', '그의 차는 빨간색이에요.', 'His', '"그의" (he의 변화형)', '"그의"는 his예요.'),
    ],
  },
  {
    id: 'g04',
    title: 'a, an, the와 여러 개(-s)',
    summary: '영어는 셀 수 있는 물건이 하나인지 여럿인지 꼭 표시해요.',
    points: ['하나: a + 자음 소리, an + 모음(아·에·이·오·우) 소리', '여러 개: 단어 끝에 -s 또는 -es', '서로 아는 그것, 세상에 하나뿐인 것: the', 'child → children처럼 모양이 바뀌는 단어도 있어요'],
    examples: [['I have a dog.', '저는 개가 한 마리 있어요.'], ['She has an orange.', '그녀는 오렌지가 하나 있어요.'], ['I have two dogs.', '저는 개가 두 마리 있어요.']],
    mistake: ['I have two dog.', 'I have two dogs.'],
    questions: [
      c('I have ___ apple.', '저는 사과가 하나 있어요.', ['an', 'a', 'two'], 'apple은 모음 소리로 시작해서 an을 써요.'),
      c('She is ___ nurse.', '그녀는 간호사예요.', ['a', 'an', 'two'], 'nurse는 자음 소리로 시작해서 a를 써요.'),
      c('I have two ___.', '저는 고양이가 두 마리 있어요.', ['cats', 'cat', 'a cat'], '두 마리니까 -s를 붙여요.'),
      c('It takes ___ hour.', '한 시간 걸려요.', ['an', 'a', 'two'], 'hour의 h는 소리가 안 나요. "아"로 시작하니 an을 써요.'),
      c('___ sun is very hot.', '태양은 아주 뜨거워요.', ['The', 'A', 'An'], '태양은 하나뿐이라 the를 써요.'),
      c('There are three ___ in the room.', '방에 아이가 세 명 있어요.', ['children', 'child', 'childs'], 'child의 여럿은 childs가 아니라 children이에요.'),
      t('I need ___ umbrella.', '우산이 하나 필요해요.', 'an', 'a / an 중 하나', 'umbrella는 모음 소리로 시작해서 an을 써요.'),
      t('I bought two ___.', '저는 상자를 두 개 샀어요.', 'boxes', 'box를 여러 개로', 'x로 끝나는 단어에는 -es를 붙여요.'),
    ],
  },
  {
    id: 'g05',
    title: '일반동사: 나는 like, 그는 likes',
    summary: 'he, she, it이 주인공이면 동사 끝에 -s가 붙어요.',
    points: ['I, you, we, they: 동사 그대로', 'he, she, it, 한 사람: 동사 + s', 'watch → watches, cry → cries, have → has'],
    examples: [['I like music.', '저는 음악을 좋아해요.'], ['He likes music.', '그는 음악을 좋아해요.'], ['She has a car.', '그녀는 차가 있어요.']],
    mistake: ['She like coffee.', 'She likes coffee.'],
    questions: [
      c('I ___ coffee every day.', '저는 매일 커피를 마셔요.', ['drink', 'drinks', 'drinking'], 'I 뒤에는 동사를 그대로 써요.'),
      c('She ___ English.', '그녀는 영어를 해요.', ['speaks', 'speak', 'speaking'], 'she 뒤에는 동사에 -s를 붙여요.'),
      c('They ___ in Busan.', '그들은 부산에 살아요.', ['live', 'lives', 'living'], 'they 뒤에는 동사를 그대로 써요.'),
      c('My father ___ at a bank.', '저희 아버지는 은행에서 일해요.', ['works', 'work', 'working'], 'my father는 한 사람(he)이라 -s를 붙여요.'),
      c('He ___ TV at night.', '그는 밤에 TV를 봐요.', ['watches', 'watchs', 'watch'], 'ch로 끝나는 동사에는 -es를 붙여요.'),
      c('We ___ a big dog.', '우리는 큰 개를 키워요.', ['have', 'has', 'having'], 'we 뒤에는 have를 그대로 써요.'),
      t('She ___ a new car.', '그녀는 새 차가 있어요.', 'has', 'have를 알맞게 바꾸기', 'have는 she 뒤에서 has로 바뀌어요.'),
      t('The baby ___ every night.', '그 아기는 매일 밤 울어요.', 'cries', 'cry를 알맞게 바꾸기 (현재)', '자음 + y로 끝나면 y를 i로 바꾸고 -es를 붙여요.'),
    ],
  },
  {
    id: 'g06',
    title: "don't, doesn't와 Do, Does 질문",
    summary: 'be동사가 아닌 동사는 do의 도움을 받아 부정하고 질문해요.',
    points: ["I, you, we, they: don't + 동사 그대로", "he, she, it: doesn't + 동사 그대로", '질문은 Do 또는 Does를 맨 앞에'],
    examples: [["I don't eat meat.", '저는 고기를 안 먹어요.'], ["He doesn't drive.", '그는 운전을 안 해요.'], ['Do you like tea?', '차 좋아해요?']],
    mistake: ["He doesn't likes tea.", "He doesn't like tea."],
    questions: [
      c('I ___ like fish.', '저는 생선을 안 좋아해요.', ["don't", "doesn't", 'am not'], 'I 뒤에서는 don\'t를 써요.'),
      c('He ___ eat meat.', '그는 고기를 안 먹어요.', ["doesn't", "don't", "isn't"], 'he 뒤에서는 doesn\'t를 써요.'),
      c('___ you like music?', '음악 좋아해요?', ['Do', 'Does', 'Are'], 'like는 일반동사라 Do로 물어요.'),
      c('___ she live here?', '그녀는 여기 살아요?', ['Does', 'Do', 'Is'], 'she에게는 Does로 물어요.'),
      c("She doesn't ___ coffee.", '그녀는 커피를 안 마셔요.', ['drink', 'drinks', 'drinking'], 'doesn\'t 뒤에는 동사를 그대로 써요. -s는 이미 does에 있어요.'),
      c('What ___ you want?', '무엇을 원해요?', ['do', 'does', 'are'], 'you에게는 do로 물어요.'),
      t('They ___ know my name.', '그들은 제 이름을 몰라요.', "don't", 'do not을 줄인 말', 'they 뒤에서는 don\'t를 써요.', ['do not']),
      t('___ your brother work here?', '형이 여기서 일해요?', 'Does', 'Do / Does 중 하나', 'your brother는 한 사람(he)이라 Does로 물어요.'),
    ],
  },
  {
    id: 'g07',
    title: '지금 하는 중: be + -ing',
    summary: '"~하고 있어요"는 be동사와 동사+ing를 함께 써요.',
    points: ['am / is / are + 동사ing', 'make → making처럼 끝의 e는 빼요', '질문은 be동사를 맨 앞으로'],
    examples: [['I am working.', '저는 일하고 있어요.'], ['She is making lunch.', '그녀는 점심을 만들고 있어요.'], ['Are you listening?', '듣고 있어요?']],
    mistake: ['I working now.', 'I am working now.'],
    questions: [
      c('I am ___ a book.', '저는 책을 읽고 있어요.', ['reading', 'read', 'reads'], 'be동사 뒤에서 "~하는 중"은 -ing를 써요.'),
      c('She ___ cooking dinner.', '그녀는 저녁을 요리하고 있어요.', ['is', 'are', 'does'], 'she에는 is를 써요.'),
      c('They are ___ soccer.', '그들은 축구를 하고 있어요.', ['playing', 'play', 'plays'], 'are 뒤에 playing을 써서 진행 중임을 나타내요.'),
      c('What are you ___?', '무엇을 하고 있어요?', ['doing', 'do', 'does'], '지금 하는 일을 물을 때는 doing이에요.'),
      c('It ___ raining now.', '지금 비가 오고 있어요.', ['is', 'are', 'does'], '날씨의 주어 it에는 is를 써요.'),
      c('He is not ___.', '그는 자고 있지 않아요.', ['sleeping', 'sleep', 'sleeps'], 'is not 뒤에도 -ing를 써요.'),
      t('We are ___ lunch.', '우리는 점심을 먹고 있어요.', 'eating', 'eat을 -ing 모양으로', 'eat에 -ing를 붙여요.'),
      t('She is ___ a cake.', '그녀는 케이크를 만들고 있어요.', 'making', 'make를 -ing 모양으로', 'make는 끝의 e를 빼고 -ing를 붙여요.'),
    ],
  },
  {
    id: 'g08',
    title: '과거의 상태: was, were',
    summary: 'am, is의 과거는 was, are의 과거는 were예요.',
    points: ['I, he, she, it: was', 'you, we, they: were', "부정: wasn't / weren't, 질문: Was...? / Were...?"],
    examples: [['I was sick yesterday.', '저는 어제 아팠어요.'], ['We were at home.', '우리는 집에 있었어요.'], ['Was it good?', '좋았어요?']],
    mistake: ['I am tired yesterday.', 'I was tired yesterday.'],
    questions: [
      c('I ___ tired yesterday.', '저는 어제 피곤했어요.', ['was', 'were', 'am'], 'yesterday(어제)라서 am의 과거 was를 써요.'),
      c('They ___ at home last night.', '그들은 어젯밤 집에 있었어요.', ['were', 'was', 'are'], 'they의 과거 be동사는 were예요.'),
      c('She ___ a nurse before.', '그녀는 전에 간호사였어요.', ['was', 'were', 'is'], 'she의 과거 be동사는 was예요.'),
      c('We ___ not late.', '우리는 늦지 않았어요.', ['were', 'was', 'am'], 'we의 과거 be동사는 were예요.'),
      c('___ you busy yesterday?', '어제 바빴어요?', ['Were', 'Was', 'Are'], 'you의 과거 were를 맨 앞으로 보내요.'),
      c('The movie ___ good.', '그 영화는 좋았어요.', ['was', 'were', 'are'], 'the movie는 하나라서 was를 써요.'),
      t('It ___ cold last week.', '지난주는 추웠어요.', 'was', 'was / were 중 하나', 'it의 과거 be동사는 was예요.'),
      t('The children ___ happy yesterday.', '아이들은 어제 행복했어요.', 'were', 'was / were 중 하나', 'children은 여럿이라 were를 써요.'),
    ],
  },
  {
    id: 'g09',
    title: '과거에 한 일: -ed와 불규칙 동사',
    summary: '지난 일은 동사에 -ed를 붙여요. 자주 쓰는 동사는 모양이 아예 바뀌기도 해요.',
    points: ['play → played, clean → cleaned', 'go → went, eat → ate, buy → bought, write → wrote', "부정: didn't + 동사 그대로, 질문: Did...?"],
    examples: [['I worked yesterday.', '저는 어제 일했어요.'], ['He went home.', '그는 집에 갔어요.'], ["We didn't sleep.", '우리는 안 잤어요.']],
    mistake: ["I didn't went.", "I didn't go."],
    questions: [
      c('I ___ my room yesterday.', '저는 어제 방을 청소했어요.', ['cleaned', 'clean', 'cleans'], '어제 한 일이라 -ed를 붙여요.'),
      c('She ___ to Japan last year.', '그녀는 작년에 일본에 갔어요.', ['went', 'goed', 'goes'], 'go의 과거는 went예요.'),
      c('We ___ pizza last night.', '우리는 어젯밤에 피자를 먹었어요.', ['ate', 'eated', 'eat'], 'eat의 과거는 ate예요.'),
      c('He ___ a new phone last week.', '그는 지난주에 새 전화기를 샀어요.', ['bought', 'buyed', 'buys'], 'buy의 과거는 bought예요.'),
      c("I didn't ___ him.", '저는 그를 못 봤어요.', ['see', 'saw', 'seeing'], 'didn\'t 뒤에는 동사를 그대로 써요.'),
      c('___ you sleep well last night?', '어젯밤에 잘 잤어요?', ['Did', 'Do', 'Were'], '지난 일을 물을 때는 Did를 써요.'),
      t('I ___ a letter yesterday.', '저는 어제 편지를 썼어요.', 'wrote', 'write의 과거', 'write의 과거는 wrote예요.'),
      t('They ___ soccer last week.', '그들은 지난주에 축구를 했어요.', 'played', 'play의 과거', 'play에 -ed를 붙여요.'),
    ],
  },
  {
    id: 'g10',
    title: '앞으로 할 일: will, be going to',
    summary: '미래의 일은 will 또는 be going to 뒤에 동사를 그대로 써서 말해요.',
    points: ['will + 동사 그대로 (주어가 바뀌어도 will)', 'am / is / are going to + 동사 그대로', "부정: will not (won't)"],
    examples: [['I will help you.', '제가 도와줄게요.'], ['She is going to cook.', '그녀는 요리할 거예요.'], ["It won't rain.", '비가 안 올 거예요.']],
    mistake: ['He will comes.', 'He will come.'],
    questions: [
      c('I ___ call you tomorrow.', '내일 전화할게요.', ['will', 'am', 'did'], '내일 할 일이라 will을 써요.'),
      c('She will ___ here soon.', '그녀는 곧 여기 올 거예요.', ['be', 'is', 'was'], 'will 뒤에는 원래 모양을 써요. is의 원래 모양은 be예요.'),
      c('I am going ___ study tonight.', '저는 오늘 밤에 공부할 거예요.', ['to', 'for', 'at'], 'be going to가 한 묶음이에요.'),
      c('They ___ going to move next month.', '그들은 다음 달에 이사할 거예요.', ['are', 'is', 'will'], 'they에는 are going to를 써요.'),
      c('We ___ not be late.', '우리는 늦지 않을 거예요.', ['will', 'are', 'do'], 'will not + 동사 그대로 써요.'),
      c('___ you help me?', '저를 도와줄래요?', ['Will', 'Are', 'Is'], 'will을 맨 앞으로 보내 부탁할 수 있어요.'),
      t('He is ___ to buy a house.', '그는 집을 살 거예요.', 'going', 'go를 -ing 모양으로', 'be going to가 한 묶음이에요.'),
      t('It will ___ tomorrow.', '내일 비가 올 거예요.', 'rain', '"비가 오다"', 'will 뒤에는 동사를 그대로 써요.'),
    ],
  },
  {
    id: 'g11',
    title: 'can, should, have to',
    summary: '동사 앞에 놓여 "할 수 있다, 하는 게 좋다, 해야 한다"를 더해 줘요.',
    points: ['can: 할 수 있다', 'should: 하는 게 좋겠다', 'have to: 해야 한다', '세 표현 모두 뒤에 동사를 그대로 써요'],
    examples: [['I can swim.', '저는 수영할 수 있어요.'], ['You should rest.', '당신은 쉬는 게 좋겠어요.'], ['I have to work.', '저는 일해야 해요.']],
    mistake: ['She can sings.', 'She can sing.'],
    questions: [
      c('I can ___ very well.', '저는 수영을 아주 잘할 수 있어요.', ['swim', 'swims', 'swimming'], 'can 뒤에는 동사를 그대로 써요.'),
      c('She ___ speak three languages.', '그녀는 3개 국어를 할 수 있어요.', ['can', 'cans', 'is'], 'can은 주어가 바뀌어도 모양이 그대로예요.'),
      c('You should ___ more water.', '물을 더 마시는 게 좋겠어요.', ['drink', 'drinks', 'drinking'], 'should 뒤에는 동사를 그대로 써요.'),
      c('I ___ drive.', '저는 운전을 못 해요.', ["can't", "don't can", 'am not'], 'can의 부정은 can\'t예요.'),
      c('___ I sit here?', '여기 앉아도 돼요?', ['Can', 'Am', 'Does'], 'Can I...?는 허락을 구하는 말이에요.'),
      c('I have ___ go now.', '저는 지금 가야 해요.', ['to', 'for', 'at'], 'have to가 한 묶음이에요.'),
      t('___ you open the door, please?', '문 좀 열어 줄 수 있어요?', 'Can', '"할 수 있다"', 'Can you...?는 부탁할 때 써요.', ['Could', 'Will', 'Would']),
      t('You ___ see a doctor.', '의사에게 가 보는 게 좋겠어요.', 'should', '"하는 게 좋겠다" (s로 시작)', '조언할 때는 should를 써요.'),
    ],
  },
  {
    id: 'g12',
    title: 'in, on, at',
    summary: '시간과 장소 앞에 붙는 짧은 말. 넓은 것은 in, 좁은 것은 at이에요.',
    points: ['시간: at 7시, on 월요일, in 5월·겨울', '장소: at 한 지점, on 표면 위, in 안쪽'],
    examples: [['I get up at six.', '저는 6시에 일어나요.'], ['We met on Friday.', '우리는 금요일에 만났어요.'], ['She lives in Korea.', '그녀는 한국에 살아요.']],
    mistake: ['See you in Monday.', 'See you on Monday.'],
    questions: [
      c('I get up ___ seven.', '저는 7시에 일어나요.', ['at', 'on', 'in'], '몇 시 앞에는 at을 써요.'),
      c('See you ___ Monday.', '월요일에 봐요.', ['on', 'in', 'at'], '요일 앞에는 on을 써요.'),
      c('My birthday is ___ May.', '제 생일은 5월이에요.', ['in', 'on', 'at'], '달 앞에는 in을 써요.'),
      c('The cup is ___ the table.', '컵은 탁자 위에 있어요.', ['on', 'in', 'to'], '표면 위에 있을 때는 on을 써요.'),
      c('The keys are ___ my bag.', '열쇠는 제 가방 안에 있어요.', ['in', 'at', 'to'], '안쪽에 있을 때는 in을 써요.'),
      c('She is ___ the bus stop.', '그녀는 버스 정류장에 있어요.', ['at', 'to', 'of'], '한 지점에 있을 때는 at을 써요.'),
      t('We have lunch ___ noon.', '우리는 정오에 점심을 먹어요.', 'at', 'in / on / at 중 하나', 'noon(정오)은 한 시점이라 at을 써요.'),
      t('It is cold ___ winter.', '겨울에는 추워요.', 'in', 'in / on / at 중 하나', '계절 앞에는 in을 써요.'),
    ],
  },
  {
    id: 'g13',
    title: 'There is, There are',
    summary: '"~가 있어요"라고 말할 때 쓰는 표현이에요.',
    points: ['하나 또는 셀 수 없는 것: There is', '여러 개: There are', '질문: Is there...? / Are there...?', '과거: There was / There were'],
    examples: [['There is a park here.', '여기 공원이 있어요.'], ['There are two rooms.', '방이 두 개 있어요.'], ['Is there a problem?', '문제가 있나요?']],
    mistake: ['There is two cats.', 'There are two cats.'],
    questions: [
      c('There ___ a cat on the sofa.', '소파 위에 고양이가 한 마리 있어요.', ['is', 'are', 'has'], '한 마리라서 is를 써요.'),
      c('There ___ two books on the desk.', '책상 위에 책이 두 권 있어요.', ['are', 'is', 'have'], '두 권이라서 are를 써요.'),
      c('___ there a bank near here?', '이 근처에 은행이 있나요?', ['Is', 'Are', 'Does'], 'a bank는 하나라서 Is를 맨 앞에 써요.'),
      c('There ___ any milk in the fridge.', '냉장고에 우유가 없어요.', ["isn't", "aren't", "doesn't"], '우유는 셀 수 없어서 isn\'t를 써요.'),
      c('How many people ___ there?', '몇 명이 있나요?', ['are', 'is', 'do'], 'people은 여러 명이라 are를 써요.'),
      c('There ___ a lot of snow last year.', '작년에는 눈이 많이 왔어요.', ['was', 'were', 'is'], '눈은 셀 수 없고 작년 일이라 was를 써요.'),
      t('There ___ seven days in a week.', '일주일은 7일이에요.', 'are', 'is / are 중 하나', '7일은 여러 날이라 are를 써요.'),
      t('There ___ some water in the glass.', '컵에 물이 조금 있어요.', 'is', 'is / are 중 하나', '물은 셀 수 없어서 is를 써요.'),
    ],
  },
  {
    id: 'g14',
    title: 'What, Where, When으로 질문하기',
    summary: '궁금한 것을 나타내는 말을 문장 맨 앞에 놓아요.',
    points: ['what 무엇, who 누구, where 어디', 'when 언제, why 왜, how 어떻게·얼마나', '순서: 의문사 + do/does/be동사 + 주어'],
    examples: [['What do you do?', '무슨 일을 하세요?'], ['Where is he?', '그는 어디 있어요?'], ['How are you?', '어떻게 지내요?']],
    mistake: ['Where you live?', 'Where do you live?'],
    questions: [
      c('___ is your name?', '이름이 뭐예요?', ['What', 'Where', 'When'], '이름처럼 "무엇"을 물을 때는 what이에요.'),
      c('___ do you live?', '어디에 살아요?', ['Where', 'What', 'Who'], '장소를 물을 때는 where예요.'),
      c('___ is your birthday?', '생일이 언제예요?', ['When', 'Who', 'Where'], '때를 물을 때는 when이에요.'),
      c('___ is that man?', '저 남자는 누구예요?', ['Who', 'What', 'When'], '사람을 물을 때는 who예요.'),
      c('___ old are you?', '몇 살이에요?', ['How', 'What', 'Why'], '나이는 how old로 물어요.'),
      c('___ are you late?', '왜 늦었어요?', ['Why', 'What', 'Who'], '이유를 물을 때는 why예요.'),
      t('How ___ is this bag?', '이 가방은 얼마예요?', 'much', 'much / many 중 하나', '가격은 how much로 물어요.'),
      t('How ___ books do you have?', '책을 몇 권 가지고 있어요?', 'many', 'much / many 중 하나', '셀 수 있는 것의 수는 how many로 물어요.'),
    ],
  },
  {
    id: 'g15',
    title: '더 크다, 가장 크다: 비교하기',
    summary: '둘을 비교할 때는 -er than, 셋 이상 중 최고는 the -est를 써요.',
    points: ['짧은 단어: tall → taller → tallest', '긴 단어: more / most + 단어', 'good → better → best는 통째로 외워요'],
    examples: [['He is older than my brother.', '그는 제 형보다 나이가 많아요.'], ['This is the biggest room.', '이것이 가장 큰 방이에요.'], ['Health is more important than money.', '건강이 돈보다 더 중요해요.']],
    mistake: ['This is more big.', 'This is bigger.'],
    questions: [
      c('I am ___ than my brother.', '저는 형보다 키가 커요.', ['taller', 'tall', 'tallest'], 'than(~보다)이 있으면 -er을 써요.'),
      c('This bag is ___ than that one.', '이 가방이 저것보다 더 비싸요.', ['more expensive', 'expensiver', 'most expensive'], '긴 단어는 앞에 more를 붙여요.'),
      c('She is the ___ student in the class.', '그녀는 반에서 가장 키가 큰 학생이에요.', ['tallest', 'taller', 'tall'], '반 전체에서 최고라 the tallest예요.'),
      c('My English is ___ than before.', '제 영어는 전보다 나아졌어요.', ['better', 'gooder', 'best'], 'good의 비교급은 better예요.'),
      c('Today is ___ than yesterday.', '오늘은 어제보다 더워요.', ['hotter', 'hoter', 'hottest'], 'hot은 t를 한 번 더 쓰고 -er을 붙여요.'),
      c('This is the ___ expensive car here.', '이것이 여기서 가장 비싼 차예요.', ['most', 'more', 'much'], '긴 단어의 "가장"은 the most예요.'),
      t('A train is ___ than a bus.', '기차는 버스보다 빨라요.', 'faster', 'fast를 "더 빠른"으로', 'fast에 -er을 붙여요.'),
      t('This is the ___ day of my life.', '오늘은 제 인생에서 가장 행복한 날이에요.', 'happiest', 'happy를 "가장 행복한"으로', 'y를 i로 바꾸고 -est를 붙여요.'),
    ],
  },
]

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id)
export const fillBlank = (q: string, a: string) => q.replace('___', a)
