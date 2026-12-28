import type { LocalLinter } from 'harper.js'

/** Checks every answer. Shared by the grammar workers of the site and of the single HTML file. */
export async function lintAll(linter: LocalLinter, answers: string[]) {
  const out = []
  for (const answer of answers)
    out.push(
      (await linter.lint(answer)).map((x) => ({
        text: x.get_problem_text(),
        fix: x.suggestions()[0]?.get_replacement_text() ?? null,
        kind: x.lint_kind(),
      })),
    )
  return out
}
