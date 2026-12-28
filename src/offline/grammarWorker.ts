import { createBinaryModuleFromUrl, LocalLinter } from 'harper.js'
import { lintAll } from '../lib/lint'

self.onmessage = async (e: MessageEvent<{ wasm: Uint8Array<ArrayBuffer>; answers: string[] }>) => {
  try {
    const url = URL.createObjectURL(new Blob([e.data.wasm], { type: 'application/wasm' }))
    const linter = new LocalLinter({ binary: createBinaryModuleFromUrl(url, 'full') })
    self.postMessage(await lintAll(linter, e.data.answers))
  } catch {
    self.postMessage(null)
  }
}
