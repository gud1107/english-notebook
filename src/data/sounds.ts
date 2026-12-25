/** Sounds Korean speakers mix up, with word pairs that differ only in that sound. */
export interface Sound {
  id: string
  title: string
  tip: string
  pairs: [a: string, aKo: string, b: string, bKo: string][]
}

export const SOUNDS: Sound[] = [
  { id: 'r-l', title: 'R과 L', tip: 'R은 혀끝이 입천장에 닿지 않게 뒤로 말고, L은 혀끝을 윗니 뒤에 꾹 붙여요.', pairs: [['right', '오른쪽', 'light', '빛'], ['road', '길', 'load', '짐'], ['rain', '비', 'lane', '차선']] },
  { id: 'f-p', title: 'F와 P', tip: 'F는 윗니를 아랫입술에 살짝 대고 바람을 내보내요. P는 두 입술을 붙였다가 터뜨려요.', pairs: [['fan', '선풍기', 'pan', '프라이팬'], ['fine', '좋은', 'pine', '소나무'], ['fast', '빠른', 'past', '지난']] },
  { id: 'v-b', title: 'V와 B', tip: 'V는 윗니를 아랫입술에 대고 떨리게 소리 내요. B는 두 입술을 붙였다가 떼요.', pairs: [['very', '매우', 'berry', '산딸기류 열매'], ['vest', '조끼', 'best', '최고의'], ['van', '승합차', 'ban', '금지하다']] },
  { id: 'th-s', title: 'TH와 S', tip: 'TH는 혀끝을 윗니와 아랫니 사이에 살짝 내밀고 바람을 내보내요. S는 혀를 내밀지 않아요.', pairs: [['think', '생각하다', 'sink', '가라앉다'], ['thick', '두꺼운', 'sick', '아픈'], ['mouth', '입', 'mouse', '쥐']] },
  { id: 'th-d', title: '울리는 TH와 D', tip: 'they의 TH는 혀끝을 이 사이에 내민 채 목을 울려요. D는 혀끝을 윗잇몸에 댔다가 떼요.', pairs: [['they', '그들', 'day', '날'], ['then', '그때', 'den', '동굴'], ['there', '거기', 'dare', '감히 ~하다']] },
  { id: 'sh-s', title: 'SH와 S', tip: 'SH는 입술을 동그랗게 내밀고 "쉬" 하듯 소리 내요. S는 입술을 옆으로 펴요.', pairs: [['she', '그녀', 'see', '보다'], ['ship', '배', 'sip', '홀짝이다'], ['shave', '면도하다', 'save', '아끼다']] },
  { id: 'ee-i', title: '긴 EE와 짧은 I', tip: 'EE는 입을 옆으로 당겨 길게, I는 힘을 빼고 "이"와 "에" 사이로 짧게 소리 내요.', pairs: [['sheep', '양', 'ship', '배'], ['seat', '자리', 'sit', '앉다'], ['heat', '열', 'hit', '치다']] },
  { id: 'a-e', title: 'A와 E', tip: 'bad의 A는 턱을 크게 내리고 "애"를 길게, bed의 E는 입을 조금만 벌려 짧게 소리 내요.', pairs: [['bad', '나쁜', 'bed', '침대'], ['sad', '슬픈', 'said', '말했다'], ['pan', '프라이팬', 'pen', '펜']] },
]
