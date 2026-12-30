# 영어 연습장

오랜만에 영어를 다시 시작하는 왕초보를 위한 단어·문법 학습 사이트입니다.

- 레벨 1~4(왕초보, 기초, 초급, 중급)를 언제든 올리고 내리기, 레벨별 수준 안내와 수준 확인 문제
- 공부 목적(생활, 여행, 비즈니스, IT 개발자, 토익, 토플, 수능·내신)을 고르면 그 단어가 더 자주 출제
- 단어 710개(71묶음)와 예문 710개: 학습하기, 플래시카드, 받아쓰기, 문장 만들기, 짝 맞추기, 테스트
- 문법 27강, 216문제
- 랜덤으로 풀기: 내 레벨까지의 단어, 문장, 문법을 순서 없이 10문제씩
- 문제마다 실제로 어디에 도움이 되는지와 관련 공부 목적 표시
- 틀린 단어와 복습할 때가 된 단어를 모아 주는 복습 화면
- 답을 낼 때마다 진도를 브라우저에 저장, 로그인하면 계정에도 저장해 모든 기기에서 이어 하기
- 원하는 요일과 시간에 휴대폰 알림으로 퀴즈 받기(매일 루틴, 여러 개의 알람)
- 문장 듣기, 말하기(브라우저 음성 인식), 책갈피로 만드는 내 단어장
- 틀린 단어·문장·문법에 별표를 달아, 그 자리에서 다시 풀고 다음 복습에서 한 번에 맞힐 때까지 다시 출제
- 오늘 공부한 내용을 메시지(글)로 내보내고, 다른 기기에 붙여 넣어 이어 하기
- QR로 보내기: 인터넷이 없는 컴퓨터에서 공부한 기록을 휴대폰 카메라로 찍어 옮기기
- 파일로 백업·복원

## 실행

```bash
npm install
npm run dev      # 개발 서버 (로그인용 DB는 .data 폴더에 자동으로 만들어짐)
npm test         # 맞춤법·문법·채점·진도 저장 테스트
npm run build    # dist 폴더에 빌드
npm run build:html # 인터넷 없이 열리는 HTML 파일 하나로 빌드 (dist-html 폴더)
```

## 배포

Vercel에서 GitHub 저장소를 불러오면 Vite로 자동 인식됩니다.
로그인에는 Postgres가 필요합니다. Vercel 프로젝트의 Storage에서 Neon을 연결하면 `DATABASE_URL`이 자동으로 들어가고, 테이블은 첫 요청 때 만들어집니다.

## HTML 파일 하나로 쓰기

`npm run build:html`은 글꼴과 문법 검사기까지 넣은 `dist-html/영어 연습장.html`(약 16MB)을 만듭니다. 문제와 화면은 사이트와 같은 코드입니다.
서버가 필요한 로그인, 알림, 다른 사람과의 리그는 빠집니다(`src/lib/offline.ts`의 `OFFLINE`). 진도는 연 브라우저에 저장됩니다.

## 메시지로 내보내기와 가져오기

`src/lib/message.ts`: 앞부분은 오늘 푼 내용, 맨 끝 `[영어연습장:…]`은 전체 기록을 압축한 코드입니다. 가져오면 `mergeProgress`로 합치므로 기존 기록은 지워지지 않습니다.

## 회사용으로 받기

`src/lib/office.ts`, `src/components/Transfer.tsx`: 인터넷이 없는 컴퓨터로 가져갈 html 파일에 지금까지의 기록을 심어 내려받습니다. 파일을 처음 열 때 한 번만 합치고(`english-notebook:seed`에 표시), 심겨 온 기록은 QR로 다시 보내지 않습니다. 기록이 없는 원본은 `npm run build`가 `dist/office.txt`로 놓습니다.

## QR로 보내기

`src/lib/qr.ts`, `src/components/Qr.tsx`: 마지막으로 보낸 뒤 새로 생기거나 달라진 기록만(`message.ts`의 `packNew`) 압축해 사이트 주소의 `#/in/` 뒤에 넣고 QR로 그립니다. 휴대폰이 그 주소를 열면 `mergeProgress`로 합칩니다. `#` 뒤는 서버로 보내지지 않습니다. 사이트 주소가 바뀌면 `src/components/Transfer.tsx`의 `HOME`도 바꿔야 합니다.

## 로그인과 동기화

- `api/`, `server/api.js`: 가입, 로그인, 진도 저장 API. 비밀번호는 scrypt 해시로만 저장합니다.
- `src/lib/sync.ts`: 기기에 먼저 저장하고 서버로 올립니다. 두 기기에서 따로 공부했으면 합칩니다.

### 계정 하나로 네 사이트 쓰기

코딩테스트(cote), 하루 한 생각(thought), 면접 연습(interview) 사이트도 이 서버의 계정을 씁니다. 각 사이트의 `vercel.json`이 `/api/*`를 여기로 넘기므로 브라우저는 늘 보고 있는 사이트하고만 통신하고, 로그인 쿠키도 사이트마다 따로 생깁니다.

- `server/sites.js`: 허용한 사이트 주소. 사이트를 늘리면 여기에 추가합니다.
- `server/saves.js`: 사이트별 기록 한 벌(`GET/PUT /api/save?app=`). 서버는 합치지 않고, 더 새 기록이 있으면 409로 돌려주어 브라우저가 합칩니다.
- 합칠 때는 항목 id 기준 합집합입니다. 계정 10개와 브라우저 35개(10개 겹침)를 합치면 35개가 됩니다.

### 기록되는 범위

내 기록 맨 위의 판은 언제부터 기록이 있는지, 어디까지 저장되는지, 무엇이 남고 안 남는지를 보여 준다. `src/lib/scope.js`와 `src/scope.css`는 네 사이트가 똑같이 쓰는 파일이라 고치면 네 곳에 같이 넣는다. 무엇을 세는지는 `src/pages/Record.tsx`의 `kindsOf`에 있다. `Progress`를 바꾸면 그 설명도 맞춘다.

### 소셜 로그인

`server/social.js`가 구글, 카카오, 네이버, 깃허브를 지원합니다. 아래 환경변수가 둘 다 있는 곳만 버튼이 나타납니다. 저장하는 것은 제공자가 준 회원 번호뿐입니다.

| 제공자 | 환경변수 |
|---|---|
| 구글 | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| 카카오 | `KAKAO_CLIENT_ID`(REST API 키), `KAKAO_CLIENT_SECRET` |
| 네이버 | `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` |
| 깃허브 | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |

제공자에 등록할 돌아올 주소는 네 사이트 모두 하나입니다: `https://english-notebook-cyan.vercel.app/api/oauth-callback`

## 링크로 보내기

`내 기록 > 링크로 보내기`는 기록 사본을 서버에 7일 동안 두고 짧은 주소(`#/in/s.…`)를 만듭니다(`server/share.js`). 카카오톡 안의 브라우저는 저장 공간이 따로라서, 받은 화면에서 평소 브라우저로 열 수 있게 안내합니다. 서버에 연결할 수 없으면 새 기록만 주소에 담습니다(`#/in/b.…`).

## 학습하기

`src/lib/modes.ts`가 단어마다 풀 방식을 정합니다. 새 단어, 틀린 단어, 복습할 때가 된 단어는 쉬운 방식부터, 익힌 단어는 지난번과 다른 방식 하나로 나옵니다. 고른 방식은 설정에 저장돼 기기끼리 맞춰집니다.

## 알림

- `server/alarms.js`: 알람 저장, 예약, 발송. `server/schedule.js`: 울릴 시각 계산. `src/lib/pick.js`: 물어볼 단어 고르기.
- 알람마다 앞으로 50시간 안에 울릴 시각을 Vercel Queues에 예약하고, 그 시각에 `api/ring.js`가 불려 Web Push로 보냅니다.
- 하루 한 번 크론(`/api/plan-alarms`)이 다음 예약을 채웁니다. 알람을 고치거나 지우면 이전 예약은 울릴 때 걸러집니다.
- 푸시 서명 키(VAPID)는 첫 사용 때 만들어 DB의 `config` 테이블에 둡니다. 지우면 모든 기기에서 알림을 다시 켜야 합니다.
- 아이폰은 iOS 16.4 이상에서 홈 화면에 추가한 경우에만 알림이 옵니다.

## 단어와 문법 고치기

- 단어: `src/data/words.js` (알림 서버도 읽어서 JavaScript)
- 목적별 단어: `src/data/purposeWords.js`, 목적과 묶음 연결: `src/data/purposes.js`, 출제 비중: `src/lib/pick.js`의 `PURPOSE_SHARE`
- 문법: `src/data/grammar.ts`
- "이럴 때 도움 돼요" 문장: `src/data/uses.ts` (묶음, 문법, 패턴, 회화를 추가하면 여기에도 한 줄 추가)
- 레벨 구성과 설명: `src/data/levels.ts`

고친 뒤 `npm test`를 실행하면 영어 사전(dictionary-en)과 문법 검사기(Harper)가 모든 단어와 문장을 다시 검사합니다.
단어의 영어 철자는 저장된 진도의 키로도 쓰이므로, 철자를 바꾸면 그 단어의 진도는 새로 시작됩니다.
