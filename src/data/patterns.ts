/** Sentence patterns: one frame, practised with several sentences until it comes naturally. */
export interface Pattern {
  id: string
  level: number
  frame: string
  ko: string
  tip: string
  items: [en: string, ko: string][]
}

export const PATTERNS: Pattern[] = [
  {
    id: 'can-i-have', level: 1, frame: 'Can I have ...?', ko: '~ 주시겠어요?', tip: '가게나 식당에서 무엇을 달라고 할 때 써요. 뒤에 please를 붙이면 더 공손해요.',
    items: [
      ['Can I have some water, please?', '물 좀 주시겠어요?'],
      ['Can I have a coffee?', '커피 한 잔 주시겠어요?'],
      ['Can I have the menu?', '메뉴 좀 주시겠어요?'],
      ['Can I have your name?', '성함이 어떻게 되세요?'],
      ['Can I have two tickets?', '표 두 장 주시겠어요?'],
    ],
  },
  {
    id: 'i-want-to', level: 1, frame: 'I want to ...', ko: '저는 ~하고 싶어요', tip: 'want to 뒤에는 동사의 원래 모양이 와요.',
    items: [
      ['I want to go home.', '저는 집에 가고 싶어요.'],
      ['I want to learn English.', '저는 영어를 배우고 싶어요.'],
      ['I want to buy this bag.', '저는 이 가방을 사고 싶어요.'],
      ['I want to eat something hot.', '저는 뜨거운 걸 먹고 싶어요.'],
      ['I want to see the sea.', '저는 바다를 보고 싶어요.'],
    ],
  },
  {
    id: 'where-is', level: 1, frame: 'Where is ...?', ko: '~는 어디에 있어요?', tip: '하나를 찾을 때는 is, 여러 개를 찾을 때는 are를 써요.',
    items: [
      ['Where is the bathroom?', '화장실은 어디에 있어요?'],
      ['Where is my phone?', '제 휴대폰은 어디에 있어요?'],
      ['Where is the bus stop?', '버스 정류장은 어디에 있어요?'],
      ['Where is your house?', '당신의 집은 어디에 있어요?'],
      ['Where are my shoes?', '제 신발은 어디에 있어요?'],
    ],
  },
  {
    id: 'do-you-have', level: 1, frame: 'Do you have ...?', ko: '~ 있어요?', tip: '가게에서 물건이 있는지 묻거나, 상대가 가지고 있는지 물을 때 써요.',
    items: [
      ['Do you have a pen?', '펜 있어요?'],
      ['Do you have this in black?', '이거 검은색으로 있어요?'],
      ['Do you have a table for two?', '두 명 앉을 자리 있어요?'],
      ['Do you have any brothers?', '남자 형제가 있어요?'],
      ['Do you have time tomorrow?', '내일 시간 있어요?'],
    ],
  },
  {
    id: 'how-much-is', level: 1, frame: 'How much is ...?', ko: '~는 얼마예요?', tip: '값을 물을 때 써요. 신발처럼 짝으로 된 물건에는 are를 써요.',
    items: [
      ['How much is this?', '이거 얼마예요?'],
      ['How much is the ticket?', '표는 얼마예요?'],
      ['How much is a cup of coffee?', '커피 한 잔에 얼마예요?'],
      ['How much is the room?', '방은 얼마예요?'],
      ['How much are these shoes?', '이 신발은 얼마예요?'],
    ],
  },
  {
    id: 'i-like', level: 1, frame: 'I like ...ing', ko: '저는 ~하는 걸 좋아해요', tip: '동사에 ing를 붙이면 "~하는 것"이라는 뜻이 돼요.',
    items: [
      ['I like cooking.', '저는 요리하는 걸 좋아해요.'],
      ['I like reading books.', '저는 책 읽는 걸 좋아해요.'],
      ['I like listening to music.', '저는 음악 듣는 걸 좋아해요.'],
      ['I like walking in the park.', '저는 공원에서 걷는 걸 좋아해요.'],
      ['I like taking pictures.', '저는 사진 찍는 걸 좋아해요.'],
    ],
  },
  {
    id: 'would-like-to', level: 2, frame: 'I would like to ...', ko: '~하고 싶습니다', tip: 'I want to보다 공손해요. 말할 때는 I\'d like to로 줄여요.',
    items: [
      ['I would like to check in.', '체크인하고 싶습니다.'],
      ['I would like to order now.', '지금 주문하고 싶습니다.'],
      ['I would like to change my seat.', '자리를 바꾸고 싶습니다.'],
      ['I would like to ask a question.', '질문을 하나 하고 싶습니다.'],
      ['I would like to pay by card.', '카드로 계산하고 싶습니다.'],
    ],
  },
  {
    id: 'can-you', level: 2, frame: 'Can you ...?', ko: '~해 줄 수 있어요?', tip: '부탁할 때 써요. Could you로 바꾸면 더 공손해요.',
    items: [
      ['Can you help me?', '저 좀 도와줄 수 있어요?'],
      ['Can you say that again?', '다시 한번 말해 줄 수 있어요?'],
      ['Can you speak more slowly?', '더 천천히 말해 줄 수 있어요?'],
      ['Can you take a picture of us?', '저희 사진 좀 찍어 줄 수 있어요?'],
      ['Can you open the window?', '창문 좀 열어 줄 수 있어요?'],
    ],
  },
  {
    id: 'have-to', level: 2, frame: 'I have to ...', ko: '저는 ~해야 해요', tip: '꼭 해야 하는 일을 말해요. he나 she 뒤에는 has to를 써요.',
    items: [
      ['I have to go now.', '저는 지금 가야 해요.'],
      ['I have to work tomorrow.', '저는 내일 일해야 해요.'],
      ['I have to call my mother.', '저는 어머니께 전화해야 해요.'],
      ['I have to get up early.', '저는 일찍 일어나야 해요.'],
      ['I have to finish this today.', '저는 이걸 오늘 끝내야 해요.'],
    ],
  },
  {
    id: 'going-to', level: 2, frame: 'I am going to ...', ko: '저는 ~할 거예요', tip: '이미 마음먹은 계획을 말할 때 써요.',
    items: [
      ['I am going to meet a friend.', '저는 친구를 만날 거예요.'],
      ['I am going to stay home.', '저는 집에 있을 거예요.'],
      ['I am going to visit Busan.', '저는 부산에 갈 거예요.'],
      ['I am going to buy a new phone.', '저는 새 휴대폰을 살 거예요.'],
      ['I am going to study tonight.', '저는 오늘 밤에 공부할 거예요.'],
    ],
  },
  {
    id: 'how-about', level: 2, frame: 'How about ...?', ko: '~는 어때요?', tip: '가볍게 제안할 때 써요. 뒤에 동사가 오면 ing를 붙여요.',
    items: [
      ['How about tomorrow?', '내일은 어때요?'],
      ['How about going for a walk?', '산책하러 가는 건 어때요?'],
      ['How about eating out tonight?', '오늘 밤에 외식하는 건 어때요?'],
      ['How about this one?', '이건 어때요?'],
      ['How about taking a taxi?', '택시를 타는 건 어때요?'],
    ],
  },
  {
    id: 'what-time', level: 2, frame: 'What time does ...?', ko: '~는 몇 시에 ~해요?', tip: '정해진 시간을 물을 때 써요. does 뒤 동사에는 s를 붙이지 않아요.',
    items: [
      ['What time does the store open?', '가게는 몇 시에 열어요?'],
      ['What time does the train leave?', '기차는 몇 시에 떠나요?'],
      ['What time does the movie start?', '영화는 몇 시에 시작해요?'],
      ['What time does breakfast end?', '아침 식사는 몇 시에 끝나요?'],
      ['What time does he come home?', '그는 몇 시에 집에 와요?'],
    ],
  },
  {
    id: 'i-think', level: 3, frame: 'I think ...', ko: '제 생각에는 ~예요', tip: '의견을 부드럽게 말해요. 반대 의견은 I do not think로 시작하는 게 자연스러워요.',
    items: [
      ['I think it is a good idea.', '좋은 생각인 것 같아요.'],
      ['I think we are lost.', '우리 길을 잃은 것 같아요.'],
      ['I think he is right.', '그의 말이 맞는 것 같아요.'],
      ['I think we should wait.', '우리는 기다리는 게 좋을 것 같아요.'],
      ['I do not think it will rain.', '비가 올 것 같지 않아요.'],
    ],
  },
  {
    id: 'have-you-ever', level: 3, frame: 'Have you ever ...?', ko: '~해 본 적 있어요?', tip: '경험을 물을 때 써요. 동사는 been, tried처럼 과거분사로 써요.',
    items: [
      ['Have you ever been to Japan?', '일본에 가 본 적 있어요?'],
      ['Have you ever tried Korean food?', '한국 음식을 먹어 본 적 있어요?'],
      ['Have you ever seen this movie?', '이 영화 본 적 있어요?'],
      ['Have you ever lived alone?', '혼자 살아 본 적 있어요?'],
      ['Have you ever lost your wallet?', '지갑을 잃어버린 적 있어요?'],
    ],
  },
  {
    id: 'used-to', level: 3, frame: 'I used to ...', ko: '저는 예전에 ~했어요', tip: '예전에는 그랬지만 지금은 아닌 일을 말해요.',
    items: [
      ['I used to live in Busan.', '저는 예전에 부산에 살았어요.'],
      ['I used to play the piano.', '저는 예전에 피아노를 쳤어요.'],
      ['I used to drink a lot of coffee.', '저는 예전에 커피를 많이 마셨어요.'],
      ['I used to be very shy.', '저는 예전에 아주 수줍음이 많았어요.'],
      ['I used to walk to school.', '저는 예전에 학교까지 걸어 다녔어요.'],
    ],
  },
  {
    id: 'it-takes', level: 3, frame: 'It takes ... to ...', ko: '~하는 데 ~ 걸려요', tip: '걸리는 시간을 말해요. takes 바로 뒤에 시간이 와요.',
    items: [
      ['It takes an hour to get there.', '거기까지 가는 데 한 시간 걸려요.'],
      ['It takes ten minutes to walk.', '걸어서 10분 걸려요.'],
      ['It takes time to learn a language.', '언어를 배우는 데는 시간이 걸려요.'],
      ['It takes two days to deliver.', '배달하는 데 이틀 걸려요.'],
      ['It takes a week to get a visa.', '비자를 받는 데 일주일 걸려요.'],
    ],
  },
  {
    id: 'looking-for', level: 3, frame: 'I am looking for ...', ko: '저는 ~를 찾고 있어요', tip: '가게에서 "뭐 찾으세요?"라는 질문에 답할 때 특히 많이 써요.',
    items: [
      ['I am looking for a gift.', '저는 선물을 찾고 있어요.'],
      ['I am looking for the station.', '저는 역을 찾고 있어요.'],
      ['I am looking for a new job.', '저는 새 직장을 찾고 있어요.'],
      ['I am looking for a smaller size.', '저는 더 작은 사이즈를 찾고 있어요.'],
      ['I am looking for my glasses.', '저는 제 안경을 찾고 있어요.'],
    ],
  },
  {
    id: 'do-you-mind', level: 3, frame: 'Do you mind if I ...?', ko: '제가 ~해도 괜찮을까요?', tip: 'mind는 "꺼리다"라서, 괜찮으면 Not at all이라고 답해요.',
    items: [
      ['Do you mind if I sit here?', '제가 여기 앉아도 괜찮을까요?'],
      ['Do you mind if I open the door?', '제가 문을 열어도 괜찮을까요?'],
      ['Do you mind if I ask your age?', '제가 나이를 여쭤봐도 괜찮을까요?'],
      ['Do you mind if I use your phone?', '제가 전화를 좀 써도 괜찮을까요?'],
      ['Do you mind if I leave early?', '제가 일찍 가도 괜찮을까요?'],
    ],
  },
  {
    id: 'wondering-if', level: 4, frame: 'I was wondering if ...', ko: '혹시 ~인지 궁금해서요', tip: '아주 공손하게 부탁하거나 물을 때 써요. 이메일에서도 자주 써요.',
    items: [
      ['I was wondering if you could help me.', '혹시 저를 도와주실 수 있을까 해서요.'],
      ['I was wondering if you were free tomorrow.', '혹시 내일 시간이 되시는지 궁금해서요.'],
      ['I was wondering if we could meet earlier.', '혹시 우리가 더 일찍 만날 수 있을까 해서요.'],
      ['I was wondering if this seat was taken.', '혹시 이 자리에 주인이 있는지 궁금해서요.'],
      ['I was wondering if I could get a refund.', '혹시 환불을 받을 수 있을까 해서요.'],
    ],
  },
  {
    id: 'looking-forward', level: 4, frame: 'I am looking forward to ...ing', ko: '~하기를 기대하고 있어요', tip: '여기서 to 뒤에는 동사원형이 아니라 ing가 와요.',
    items: [
      ['I am looking forward to meeting you.', '만나 뵙기를 기대하고 있어요.'],
      ['I am looking forward to working with you.', '함께 일하기를 기대하고 있어요.'],
      ['I am looking forward to hearing from you.', '답장을 기다리고 있겠습니다.'],
      ['I am looking forward to seeing the results.', '결과를 보기를 기대하고 있어요.'],
      ['I am looking forward to the weekend.', '주말을 기대하고 있어요.'],
    ],
  },
  {
    id: 'depends-on', level: 4, frame: 'It depends on ...', ko: '~에 따라 달라요', tip: '딱 잘라 답하기 어려울 때 써요. It depends만 써도 돼요.',
    items: [
      ['It depends on the weather.', '날씨에 따라 달라요.'],
      ['It depends on the price.', '가격에 따라 달라요.'],
      ['It depends on how much time we have.', '우리에게 시간이 얼마나 있는지에 따라 달라요.'],
      ['It depends on what you need.', '무엇이 필요한지에 따라 달라요.'],
      ['It depends on your experience.', '당신의 경험에 따라 달라요.'],
    ],
  },
  {
    id: 'would-rather', level: 4, frame: 'I would rather ... than ...', ko: '~하느니 차라리 ~하겠어요', tip: '둘 중 더 하고 싶은 것을 말해요. rather와 than 뒤에는 동사원형이 와요.',
    items: [
      ['I would rather walk than take a taxi.', '택시를 타느니 차라리 걷겠어요.'],
      ['I would rather stay home than go out.', '나가느니 차라리 집에 있겠어요.'],
      ['I would rather call than send an email.', '이메일을 보내느니 차라리 전화하겠어요.'],
      ['I would rather wait than come back later.', '나중에 다시 오느니 차라리 기다리겠어요.'],
      ['I would rather cook than order food.', '음식을 시키느니 차라리 요리하겠어요.'],
    ],
  },
  {
    id: 'no-need-to', level: 4, frame: 'There is no need to ...', ko: '~할 필요 없어요', tip: '상대를 안심시키거나 부담을 덜어 줄 때 써요.',
    items: [
      ['There is no need to worry.', '걱정할 필요 없어요.'],
      ['There is no need to hurry.', '서두를 필요 없어요.'],
      ['There is no need to apologize.', '사과할 필요 없어요.'],
      ['There is no need to change the plan.', '계획을 바꿀 필요 없어요.'],
      ['There is no need to print this document.', '이 문서를 출력할 필요 없어요.'],
    ],
  },
  {
    id: 'should-have', level: 4, frame: 'I should have ...', ko: '~했어야 했는데요', tip: '하지 않은 일을 후회할 때 써요. have 뒤에는 과거분사가 와요.',
    items: [
      ['I should have called you.', '당신에게 전화했어야 했는데요.'],
      ['I should have left earlier.', '더 일찍 떠났어야 했는데요.'],
      ['I should have brought an umbrella.', '우산을 가져왔어야 했는데요.'],
      ['I should have checked the date.', '날짜를 확인했어야 했는데요.'],
      ['I should have studied harder.', '더 열심히 공부했어야 했는데요.'],
    ],
  },
]
