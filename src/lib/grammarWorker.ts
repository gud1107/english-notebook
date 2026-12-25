import { LocalLinter } from 'harper.js'
import { binary } from 'harper.js/binary'

/** Runs the checker away from the page, so that nothing freezes while it starts. */
const linter = new LocalLinter({ binary })

self.onmessage = async (e: MessageEvent<string[]>) => {
  try {
    const out = []
    for (const answer of e.data)
      out.push(
        (await linter.lint(answer)).map((x) => ({
          text: x.get_problem_text(),
          fix: x.suggestions()[0]?.get_replacement_text() ?? null,
          kind: x.lint_kind(),
        })),
      )
    self.postMessage(out)
  } catch {
    self.postMessage(null)
  }
}
