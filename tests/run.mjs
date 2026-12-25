// VS Code terminals on Windows start in "c:\..." and vitest then loads itself twice
// (c:\ and C:\). Resolve the real path first so that `npm test` works everywhere.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'

const cwd = realpathSync.native(process.cwd()).replace(/^[a-z]:/, (d) => d.toUpperCase())
const vitest = join(cwd, 'node_modules', 'vitest', 'vitest.mjs')
const { status } = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(status ?? 1)
