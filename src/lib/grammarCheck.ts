import { startGrammar } from './startGrammar'

export interface Problem {
  /** The words in question. */
  text: string
  /** What to write instead; empty = leave it out. */
  fix: string | null
  kind: string
}

const KINDS: Record<string, string> = {
  Spelling: '스펠링', Typo: '스펠링', Capitalization: '대문자', Agreement: '수 일치', Punctuation: '문장 부호',
  Repetition: '반복', Usage: '쓰임', WordChoice: '단어 선택', Style: '표현', Readability: '표현', Redundancy: '반복',
}

/** The checker is a large download, so call this only when somebody asks for it. It runs on the device. */
export async function checkGrammar(answers: string[]): Promise<Problem[][]> {
  const worker = await startGrammar(answers)
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<Problem[][] | null>) => {
      worker.terminate()
      if (data) resolve(data.map((list) => list.map((x) => ({ ...x, kind: KINDS[x.kind] ?? '문법' }))))
      else reject(new Error('grammar checker'))
    }
    worker.onerror = () => {
      worker.terminate()
      reject(new Error('grammar checker'))
    }
  })
}
