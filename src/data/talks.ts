/** Conversations with a script. The learner answers freely; `need` says what a good answer contains. */
export interface Need {
  label: string
  /** Any one of these phrases is enough. */
  any: string[]
}
export interface Turn {
  them: [en: string, ko: string]
  goal: string
  need: Need[]
  model: [en: string, ko: string]
}
export interface Talk {
  id: string
  title: string
  who: string
  level: number
  purposes: string[]
  turns: Turn[]
  end: [en: string, ko: string]
}

const ASK = ['can i', 'could i', 'may i', 'i would like', 'i will have', 'i will take', 'i want', 'please']

export const TALKS: Talk[] = [
  {
    id: 'cafe', title: '카페에서 주문하기', who: '카페 직원', level: 1, purposes: ['travel', 'daily'],
    turns: [
      { them: ['Hello! What can I get for you?', '안녕하세요! 무엇을 드릴까요?'], goal: '커피 한 잔을 주문해 보세요', need: [{ label: '주문하는 말', any: ASK }, { label: 'coffee', any: ['coffee', 'latte', 'americano'] }], model: ['Can I have a coffee, please?', '커피 한 잔 주시겠어요?'] },
      { them: ['Hot or iced?', '뜨거운 걸로 드릴까요, 차가운 걸로 드릴까요?'], goal: '뜨거운 것 또는 차가운 것을 골라 보세요', need: [{ label: 'hot 또는 iced', any: ['hot', 'iced', 'ice', 'cold'] }], model: ['Hot, please.', '뜨거운 걸로 주세요.'] },
      { them: ['For here or to go?', '드시고 가세요, 가져가세요?'], goal: '가져간다고 하거나, 먹고 간다고 말해 보세요', need: [{ label: 'to go 또는 for here', any: ['to go', 'for here', 'take out', 'here'] }], model: ['To go, please.', '가져갈게요.'] },
      { them: ['That is four dollars.', '4달러입니다.'], goal: '카드로 내도 되는지 물어보세요', need: [{ label: '허락을 묻는 말', any: ['can i', 'could i', 'may i', 'do you take'] }, { label: 'card', any: ['card', 'cards'] }], model: ['Can I pay by card?', '카드로 계산해도 되나요?'] },
    ],
    end: ['Of course. Have a nice day!', '그럼요. 좋은 하루 보내세요!'],
  },
  {
    id: 'smalltalk', title: '처음 만난 사람과 인사하기', who: '새로운 이웃', level: 1, purposes: ['daily'],
    turns: [
      { them: ['Hi! I am your new neighbor, Sam.', '안녕하세요! 새로 온 이웃 샘이에요.'], goal: '반갑다고 하고 이름을 말해 보세요', need: [{ label: '반갑다는 말', any: ['nice to meet', 'good to meet', 'pleased to meet', 'great to meet'] }, { label: '이름 소개', any: ['i am', 'my name is'] }], model: ['Nice to meet you. I am Mina.', '만나서 반가워요. 저는 미나예요.'] },
      { them: ['Nice to meet you too. What do you do?', '저도 반가워요. 무슨 일을 하세요?'], goal: '직업을 말해 보세요', need: [{ label: '직업을 말하는 문장', any: ['i am', 'i work', 'i study', 'my job is'] }], model: ['I work at a bank.', '저는 은행에서 일해요.'] },
      { them: ['That sounds interesting! What do you do on weekends?', '재미있겠네요! 주말에는 뭐 하세요?'], goal: '주말에 하는 일을 말해 보세요', need: [{ label: 'I로 시작하는 문장', any: ['i usually', 'i like', 'i often', 'i go', 'i watch', 'i read', 'i play', 'i meet', 'i sleep', 'i stay', 'i cook', 'i study', 'i walk', 'i clean', 'i exercise'] }], model: ['I usually meet my friends.', '저는 보통 친구들을 만나요.'] },
      { them: ['Me too! Let us have coffee sometime.', '저도요! 언제 커피 한잔해요.'], goal: '좋다고 대답해 보세요', need: [{ label: '좋다는 대답', any: ['sounds good', 'sounds great', 'sure', 'great', 'good idea', 'i would love', 'okay', 'yes', 'of course'] }], model: ['Sounds good!', '좋아요!'] },
    ],
    end: ['Great! See you soon.', '좋아요! 곧 봐요.'],
  },
  {
    id: 'hotel', title: '호텔 체크인', who: '호텔 직원', level: 2, purposes: ['travel'],
    turns: [
      { them: ['Good evening. How can I help you?', '안녕하세요. 무엇을 도와드릴까요?'], goal: '체크인하고 싶다고 말해 보세요', need: [{ label: 'check in', any: ['check in', 'checking in'] }], model: ['I would like to check in.', '체크인하고 싶습니다.'] },
      { them: ['Do you have a reservation?', '예약하셨나요?'], goal: '예약했다고 하고 이름을 말해 보세요', need: [{ label: '예약했다는 말', any: ['yes', 'i have a reservation', 'i booked', 'i made a reservation'] }, { label: '이름', any: ['name', 'under', 'i am'] }], model: ['Yes, my name is Mina Kim.', '네, 제 이름은 김미나예요.'] },
      { them: ['Thank you. Your room is on the fifth floor.', '감사합니다. 객실은 5층입니다.'], goal: '아침 식사가 몇 시에 시작하는지 물어보세요', need: [{ label: '시간을 묻는 말', any: ['what time', 'when'] }, { label: 'breakfast', any: ['breakfast'] }], model: ['What time does breakfast start?', '아침 식사는 몇 시에 시작하나요?'] },
      { them: ['Breakfast starts at seven.', '아침 식사는 7시에 시작합니다.'], goal: '와이파이 비밀번호를 물어보세요', need: [{ label: '묻는 말', any: ['what is', 'can i', 'could i', 'may i', 'can you', 'could you', 'do you have'] }, { label: 'password', any: ['password'] }], model: ['What is the internet password?', '인터넷 비밀번호가 뭐예요?'] },
    ],
    end: ['It is on your key card. Enjoy your stay!', '카드 키에 적혀 있어요. 편히 쉬세요!'],
  },
  {
    id: 'airport', title: '입국 심사', who: '심사관', level: 2, purposes: ['travel'],
    turns: [
      { them: ['May I see your passport?', '여권을 보여 주시겠어요?'], goal: '여권을 건네며 말해 보세요', need: [{ label: '건네는 말', any: ['here it is', 'here you are', 'here you go', 'here is', 'sure', 'yes'] }], model: ['Here you are.', '여기 있습니다.'] },
      { them: ['What is the purpose of your visit?', '방문 목적이 무엇인가요?'], goal: '여행 또는 출장으로 왔다고 말해 보세요', need: [{ label: '방문 목적', any: ['travel', 'traveling', 'trip', 'vacation', 'holiday', 'business', 'sightseeing', 'tourist', 'tour'] }], model: ['I am here on vacation.', '휴가로 왔어요.'] },
      { them: ['How long will you stay?', '얼마나 머무르실 건가요?'], goal: '머무르는 기간을 말해 보세요', need: [{ label: '기간', any: ['day', 'days', 'week', 'weeks', 'month', 'months', 'night', 'nights'] }], model: ['I will stay for five days.', '5일 동안 머무를 거예요.'] },
      { them: ['Where are you staying?', '어디에서 묵으시나요?'], goal: '묵을 곳을 말해 보세요', need: [{ label: '장소를 말하는 말', any: ['at', 'in', 'with'] }, { label: '묵을 곳', any: ['hotel', 'house', 'friend', 'friends', 'apartment', 'hostel'] }], model: ['I am staying at a hotel downtown.', '시내에 있는 호텔에서 묵어요.'] },
    ],
    end: ['Welcome, and enjoy your trip.', '환영합니다. 즐거운 여행 되세요.'],
  },
  {
    id: 'doctor', title: '병원에서 증상 말하기', who: '의사', level: 3, purposes: ['daily', 'travel'],
    turns: [
      { them: ['What seems to be the problem?', '어디가 불편하세요?'], goal: '열이 있다고 말해 보세요', need: [{ label: 'I have', any: ['i have', 'i got', 'i am having'] }, { label: 'fever', any: ['fever', 'temperature'] }], model: ['I have a fever.', '열이 있어요.'] },
      { them: ['When did it start?', '언제부터 그랬어요?'], goal: '언제 시작됐는지 말해 보세요', need: [{ label: '시점', any: ['yesterday', 'ago', 'last', 'this morning', 'today', 'since', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] }], model: ['It started two days ago.', '이틀 전에 시작됐어요.'] },
      { them: ['Do you have any allergies?', '알레르기가 있으세요?'], goal: '있는지 없는지 답해 보세요', need: [{ label: '있다 또는 없다', any: ['yes', 'no', 'i am allergic', 'i do not', 'i have'] }], model: ['No, I do not have any allergies.', '아니요, 알레르기는 없어요.'] },
      { them: ['Take this medicine after meals.', '이 약을 식사 후에 드세요.'], goal: '하루에 몇 번 먹는지 물어보세요', need: [{ label: 'how many times 또는 how often', any: ['how many times', 'how often'] }], model: ['How many times a day should I take it?', '하루에 몇 번 먹어야 하나요?'] },
    ],
    end: ['Three times a day. Get well soon!', '하루에 세 번이요. 얼른 나으세요!'],
  },
  {
    id: 'refund', title: '가게에서 환불받기', who: '가게 직원', level: 3, purposes: ['travel', 'daily', 'toeic'],
    turns: [
      { them: ['Hi, is there something I can help you with?', '안녕하세요, 도와드릴 일이 있을까요?'], goal: '이 물건을 반품하고 싶다고 말해 보세요', need: [{ label: '하고 싶다는 말', any: ['i would like', 'i want', 'can i', 'could i'] }, { label: 'return 또는 refund', any: ['return', 'refund', 'money back'] }], model: ['I would like to return this shirt.', '이 셔츠를 반품하고 싶어요.'] },
      { them: ['Is there anything wrong with it?', '물건에 문제가 있나요?'], goal: '너무 작다고 말해 보세요', need: [{ label: 'too small', any: ['too small', 'too tight', 'small for me', 'does not fit'] }], model: ['It is too small for me.', '저에게 너무 작아요.'] },
      { them: ['Do you have the receipt?', '영수증 있으세요?'], goal: '영수증을 건네며 말해 보세요', need: [{ label: '건네는 말', any: ['here it is', 'here you are', 'here you go', 'here is', 'yes'] }], model: ['Yes, here it is.', '네, 여기 있어요.'] },
      { them: ['Would you like to exchange it instead?', '대신 교환하시겠어요?'], goal: '더 큰 사이즈가 있는지 물어보세요', need: [{ label: '있는지 묻는 말', any: ['do you have', 'is there', 'can i', 'could i'] }, { label: '더 큰 사이즈', any: ['bigger', 'larger', 'large', 'next size'] }], model: ['Do you have a larger size?', '더 큰 사이즈 있어요?'] },
    ],
    end: ['Yes, we do. I will get it for you.', '네, 있어요. 가져다드릴게요.'],
  },
  {
    id: 'meeting', title: '회의에서 의견 말하기', who: '팀장', level: 4, purposes: ['business', 'toeic', 'dev'],
    turns: [
      { them: ['Thank you for joining. What do you think about the new plan?', '참석해 줘서 고마워요. 새 계획을 어떻게 생각하세요?'], goal: '좋은 계획이라고 생각한다고 말해 보세요', need: [{ label: '의견을 여는 말', any: ['i think', 'in my opinion', 'i believe', 'i feel', 'i like'] }, { label: '긍정적인 말', any: ['good', 'great', 'like', 'excellent', 'nice', 'solid'] }], model: ['I think it is a good plan.', '좋은 계획이라고 생각해요.'] },
      { them: ['Do you see any risks?', '걱정되는 점이 있나요?'], goal: '시간이 충분하지 않을 수 있다고 말해 보세요', need: [{ label: '시간 이야기', any: ['time', 'deadline', 'schedule'] }, { label: '부족하다는 말', any: ['not', 'tight', 'short', 'worried', 'concerned', 'more'] }], model: ['We may not have enough time.', '시간이 충분하지 않을 수 있어요.'] },
      { them: ['Good point. What do you suggest?', '좋은 지적이에요. 어떻게 하면 좋을까요?'], goal: '마감을 일주일 미루자고 제안해 보세요', need: [{ label: '제안하는 말', any: ['i suggest', 'we should', 'how about', 'we could', 'why do not we', 'can we', 'let us', 'i would like'] }, { label: '미루는 말', any: ['postpone', 'extend', 'move', 'delay', 'push', 'one more week', 'another week', 'one week'] }], model: ['We should postpone the deadline by one week.', '마감을 일주일 미루는 게 좋겠어요.'] },
      { them: ['All right. Can you send me a summary?', '좋아요. 요약을 보내 줄 수 있어요?'], goal: '오늘 안에 보내겠다고 말해 보세요', need: [{ label: '보내겠다는 말', any: ['i will', 'i can', 'sure', 'of course'] }, { label: '언제', any: ['today', 'this afternoon', 'by', 'tonight', 'end of the day', 'right away', 'soon'] }], model: ['Sure, I will send it by the end of the day.', '그럼요, 오늘 안에 보낼게요.'] },
    ],
    end: ['Perfect. Thank you, everyone.', '완벽해요. 모두 고마워요.'],
  },
  {
    id: 'standup', title: '개발팀 스탠드업 미팅', who: '스크럼 마스터', level: 3, purposes: ['dev'],
    turns: [
      { them: ['Good morning! What did you work on yesterday?', '좋은 아침이에요! 어제 무슨 일을 했나요?'], goal: '어제 로그인 버그를 고쳤다고 말해 보세요', need: [{ label: '고쳤다는 말(과거형)', any: ['fixed', 'solved', 'resolved', 'worked on', 'finished'] }, { label: 'bug', any: ['bug', 'bugs', 'issue', 'error', 'problem'] }], model: ['I fixed a bug in the login page.', '로그인 페이지의 버그를 고쳤어요.'] },
      { them: ['Nice work. What are you going to do today?', '잘했어요. 오늘은 뭘 할 건가요?'], goal: '새 API 테스트를 작성할 거라고 말해 보세요', need: [{ label: '할 일을 말하는 말', any: ['i will', 'i am going to', 'i plan to', 'i am planning to', 'i am working on'] }, { label: 'test', any: ['test', 'tests', 'testing'] }], model: ['I am going to write tests for the new feature.', '새 기능의 테스트를 작성할 거예요.'] },
      { them: ['Is anything blocking you?', '막히는 일이 있나요?'], goal: '코드 리뷰를 기다리고 있다고 말해 보세요', need: [{ label: '기다린다는 말', any: ['waiting', 'wait', 'blocked', 'need'] }, { label: 'review', any: ['review', 'reviewer'] }], model: ['I am waiting for a code review.', '코드 리뷰를 기다리고 있어요.'] },
      { them: ['I can review it this afternoon.', '제가 오늘 오후에 리뷰할 수 있어요.'], goal: '고맙다고 말해 보세요', need: [{ label: '고맙다는 말', any: ['thank you', 'thanks', 'appreciate'] }], model: ['Thank you. That would be great.', '고마워요. 그러면 정말 좋겠어요.'] },
    ],
    end: ['No problem. Have a good day!', '천만에요. 좋은 하루 보내요!'],
  },
  {
    id: 'incident', title: '서비스 장애 보고하기', who: '해외 지사 매니저', level: 4, purposes: ['dev', 'business'],
    turns: [
      { them: ['Customers cannot log in. What is going on?', '고객들이 로그인을 못 하고 있어요. 무슨 일인가요?'], goal: '문제를 조사하고 있다고 말해 보세요', need: [{ label: '조사 중이라는 말', any: ['investigating', 'looking into', 'checking', 'working on'] }], model: ['We are investigating the problem now.', '지금 문제를 조사하고 있습니다.'] },
      { them: ['Do you know the cause?', '원인을 아나요?'], goal: '데이터베이스가 응답하지 않는다고 말해 보세요', need: [{ label: 'database', any: ['database', 'server'] }, { label: '응답하지 않는다는 말', any: ['not responding', 'does not respond', 'is down', 'not working', 'too slow', 'stopped'] }], model: ['The database is not responding.', '데이터베이스가 응답하지 않습니다.'] },
      { them: ['How long will it take to fix it?', '고치는 데 얼마나 걸릴까요?'], goal: '30분쯤 걸릴 거라고 말해 보세요', need: [{ label: '걸린다는 말', any: ['take', 'takes', 'need', 'within', 'in about'] }, { label: '시간', any: ['minutes', 'half an hour', 'an hour', 'hour', 'hours'] }], model: ['It will take about thirty minutes.', '30분쯤 걸릴 겁니다.'] },
      { them: ['Please keep me updated.', '진행 상황을 계속 알려 주세요.'], goal: '고치면 바로 알려 주겠다고 말해 보세요', need: [{ label: '알려 주겠다는 말', any: ['i will let you know', 'i will update', 'i will send', 'i will tell you', 'i will notify', 'we will let you know', 'i will keep you'] }], model: ['I will let you know as soon as we fix it.', '고치는 대로 바로 알려 드리겠습니다.'] },
    ],
    end: ['Thank you for the quick response.', '빠르게 대응해 줘서 고마워요.'],
  },
  {
    id: 'interview', title: '영어 면접', who: '면접관', level: 4, purposes: ['business', 'dev', 'toeic', 'school', 'toefl'],
    turns: [
      { them: ['Please tell me about yourself.', '자기소개를 해 주세요.'], goal: '직업이나 전공, 경력을 말해 보세요', need: [{ label: '나를 소개하는 말', any: ['i am', 'i have', 'i work', 'i worked', 'i study', 'i studied', 'my name is'] }], model: ['I am a web developer with three years of experience.', '저는 3년 경력의 웹 개발자입니다.'] },
      { them: ['What are your strengths?', '당신의 장점은 무엇인가요?'], goal: '장점을 하나 말해 보세요', need: [{ label: '장점을 말하는 말', any: ['i am good at', 'my strength', 'i am', 'i can', 'i work well', 'i learn'] }], model: ['I am good at solving problems.', '저는 문제를 해결하는 일을 잘합니다.'] },
      { them: ['Why do you want to work here?', '왜 여기서 일하고 싶으신가요?'], goal: 'because나 want를 써서 이유를 말해 보세요', need: [{ label: '이유를 말하는 말', any: ['because', 'i want to', 'i would like to', 'since', 'i like'] }], model: ['I want to grow with a strong team.', '좋은 팀과 함께 성장하고 싶습니다.'] },
      { them: ['Do you have any questions for us?', '저희에게 궁금한 점이 있으신가요?'], goal: '팀이 몇 명인지 물어보세요', need: [{ label: '수나 크기를 묻는 말', any: ['how many', 'how big', 'how large', 'what is the size'] }, { label: 'team', any: ['team', 'people', 'members'] }], model: ['How many people are on the team?', '팀에는 몇 명이 있나요?'] },
    ],
    end: ['There are eight of us. Thank you for coming.', '여덟 명입니다. 와 주셔서 감사합니다.'],
  },
]
