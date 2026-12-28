import qrcode from 'qrcode-generator'

/**
 * Hands the record over as QR codes, from a computer without internet. The gzipped record itself is in the
 * address, after the #, so it never reaches a server. The phone's camera opens the site, which merges it.
 *   address  HOME#/in/<set>.<number>.<how many>.<piece>
 *   set      the last 8 bytes of the gzip data (CRC32 and length), so that codes made at different times never mix
 *   piece    the bytes as a decimal number: QR codes store digits compactly, about 25% smaller than base64
 */
/** Bytes per code. More means fewer codes, but smaller dots that are harder to scan. */
const PIECE = 700
/** With more codes than this, copying the message is quicker. */
export const MANY = 10

/** The leading 01 protects pieces that start with zeros. */
const digits = (b: Uint8Array) => BigInt('0x01' + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')).toString()
const bytes = (s: string) => (BigInt(s).toString(16).replace(/^1/, '').match(/../g) ?? []).map((x) => parseInt(x, 16))

/** Address and digits, which are stored in the code in two different ways. */
export type Link = [head: string, num: string]
export function links(home: string, z: Uint8Array): Link[] {
  const id = Array.from(z.slice(-8), (x) => x.toString(36).padStart(2, '0')).join('')
  const n = Math.ceil(z.length / PIECE)
  const size = Math.ceil(z.length / n)
  return Array.from({ length: n }, (_, i) => [`${home}#/in/${id}.${i + 1}.${n}.`, digits(z.slice(i * size, (i + 1) * size))])
}

export interface Box {
  id: string
  n: number
  parts: Record<string, string>
}
/** Collects the pieces. `z` is there once all have arrived; `box` is to be kept for the next one. Undefined = the address was cut. */
export function take(part: string, was: Box | undefined): { box: Box; left: number[]; z?: Uint8Array<ArrayBuffer> } | undefined {
  const m = /^([0-9a-z]+)\.(\d{1,3})\.(\d{1,3})\.(\d+)$/.exec(part)
  if (!m || +m[2] < 1 || +m[2] > +m[3]) return
  const [, id, i, n, piece] = m
  const box: Box = { id, n: +n, parts: { ...(was?.id === id && was.n === +n ? was.parts : {}), [i]: piece } }
  const all = Array.from({ length: box.n }, (_, k) => k + 1)
  const left = all.filter((k) => !box.parts[k])
  return { box, left, z: left.length ? undefined : Uint8Array.from(all.flatMap((k) => bytes(box.parts[k]))) }
}

export function draw(canvas: HTMLCanvasElement, [head, num]: Link) {
  const q = qrcode(0, 'L')
  q.addData(head, 'Byte')
  q.addData(num, 'Numeric')
  q.make()
  const n = q.getModuleCount()
  const edge = 4
  const all = n + edge * 2
  const dpr = devicePixelRatio || 1
  // Whole screen pixels per dot keep the edges sharp.
  const px = Math.max(2, Math.floor((Math.min(innerWidth * 0.8, innerHeight * 0.68, 760) * dpr) / all))
  canvas.width = canvas.height = all * px
  canvas.style.width = canvas.style.height = `${(all * px) / dpr}px`
  const g = canvas.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.fillStyle = '#000'
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + edge) * px, (y + edge) * px, px, px)
}

/** A 53-bit fingerprint (cyrb53) that shows whether a value has changed. */
export function mark(v: unknown) {
  const s = JSON.stringify(v) ?? ''
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
/** Leaves out everything that is exactly as it was sent before. `marks` are to be saved once the codes were scanned. */
export function unsent<T extends Record<string, Record<string, unknown>>>(all: T, sent: string[]) {
  const had = new Set(sent)
  const marks: string[] = []
  let count = 0
  const news = Object.fromEntries(
    Object.entries(all).map(([name, items]) => [
      name,
      Object.fromEntries(
        Object.entries(items).filter(([k, v]) => {
          const m = mark([name, k, v])
          marks.push(m)
          if (had.has(m)) return false
          count++
          return true
        }),
      ),
    ]),
  ) as T
  return { news, marks, count }
}
