/** Speech recognition of the browser. Not in the TypeScript DOM library yet. */
interface Recognition {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type Browser = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }

const browser = (typeof window === 'undefined' ? {} : window) as Browser
const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
export const canListen = !!Recognizer

const ERRORS: Record<string, string> = {
  'not-allowed': '마이크를 쓸 수 없어요. 브라우저 설정에서 이 사이트의 마이크를 허용해 주세요.',
  'service-not-allowed': '이 브라우저에서는 음성 인식을 쓸 수 없어요. 크롬이나 사파리에서 열어 주세요.',
  'audio-capture': '마이크를 찾지 못했어요.',
  network: '음성 인식 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
}

export interface Heard {
  /** Several guesses, best first. Empty when nothing was understood. */
  guesses: string[]
  error?: string
}

/** Listens for one sentence. `stop` ends early and still uses what was heard, `cancel` throws it away. */
export function listen(onDone: (h: Heard) => void) {
  const rec = new Recognizer!()
  let result: Heard = { guesses: [], error: '잘 들리지 않았어요. 조금 더 크게 말해 보세요.' }
  let cancelled = false
  rec.lang = 'en-US'
  rec.maxAlternatives = 5
  rec.interimResults = false
  rec.onresult = (e) => {
    result = { guesses: Array.from(e.results[0], (a) => a.transcript) }
  }
  rec.onerror = (e) => {
    if (ERRORS[e.error]) result = { guesses: [], error: ERRORS[e.error] }
  }
  rec.onend = () => {
    if (!cancelled) onDone(result)
  }
  rec.start()
  return {
    stop: () => rec.stop(),
    cancel: () => {
      cancelled = true
      rec.abort()
    },
  }
}
