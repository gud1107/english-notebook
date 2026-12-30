import { fromBase64, toBase64 } from './pack'

/**
 * The single HTML file for a PC without internet, with the study record put inside. Opening the file
 * there merges the record. The build leaves an empty copy of the file next to the site.
 */
const FILE = '/office.txt'
const SEED = 'seed'

/** Base64 has no character that could end the tag. The new tag goes first, because the code further down may contain "<head>". */
export function withSeed(html: string, z: Uint8Array) {
  if (!html.includes('<head>')) throw new Error('<head> not found')
  return html.replace('<head>', () => `<head><script type="text/plain" id="${SEED}">${toBase64(z)}</script>`)
}
export async function officeFile(z: Uint8Array) {
  const res = await fetch(FILE)
  // A missing file can come back as the start page.
  if (!res.ok || res.headers.get('content-type')?.includes('text/html')) throw new Error(`${FILE} ${res.status}`)
  return withSeed(await res.text(), z)
}
export const seedHere = () => document.getElementById(SEED)?.textContent?.trim() ?? ''
export const readSeed = (code: string) => fromBase64(code)
