import { fromBase64, gunzip } from '../lib/pack'
import GrammarWorker from './grammarWorker?worker&inline'

/** The checker sits compressed in its own tag of the page, so it costs nothing until somebody asks for it. */
export const startGrammar = async (answers: string[]): Promise<Worker> => {
  const wasm = await gunzip(fromBase64(document.getElementById('grammar-checker')!.textContent!.trim()))
  const worker = new GrammarWorker()
  worker.postMessage({ wasm, answers }, [wasm.buffer])
  return worker
}
