import { LocalLinter } from 'harper.js'
import { binary } from 'harper.js/binary'
import { lintAll } from './lint'

/** Runs the checker away from the page, so that nothing freezes while it starts. */
const linter = new LocalLinter({ binary })

self.onmessage = async (e: MessageEvent<string[]>) => {
  try {
    self.postMessage(await lintAll(linter, e.data))
  } catch {
    self.postMessage(null)
  }
}
