import { request } from './api'
import { packAll, packNew, unpackNew } from './message'
import { OFFLINE } from './offline'
import { fromUrl64, toUrl64 } from './pack'
import type { Progress } from './progress'

/**
 * The record as a link for a chat app.
 *   HOME#/in/s.<id>    the site keeps a copy for some days; short, and holds everything
 *   HOME#/in/b.<data>  the record itself, when the site cannot be reached; only what a QR code would send
 */
const MAX_DATA = 6000

export type Made = { url: string; days?: number } | 'empty' | 'long'

export async function makeLink(home: string, p: Progress, sent: string[]): Promise<Made> {
  if (!OFFLINE) {
    const reply = await request('POST', 'share', { code: toUrl64(await packAll(p)) })
    if (reply.status === 200) return { url: `${home}#/in/s.${reply.body.id}`, days: Number(reply.body.days) }
  }
  const { z } = await packNew(p, sent)
  if (!z) return 'empty'
  const data = toUrl64(z)
  return data.length > MAX_DATA ? 'long' : { url: `${home}#/in/b.${data}` }
}

export const isLink = (part: string) => /^[sb]\./.test(part)

/** `gone`: too old or cut. `offline`: no connection. */
export async function readLink(part: string): Promise<Progress | 'gone' | 'offline'> {
  let code = part.slice(2)
  if (part.startsWith('s.')) {
    const reply = await request('GET', `share?id=${encodeURIComponent(code)}`)
    if (reply.status !== 200) return reply.status === 404 ? 'gone' : 'offline'
    code = String(reply.body.code)
  }
  try {
    return (await unpackNew(fromUrl64(code) as Uint8Array<ArrayBuffer>)) ?? 'gone'
  } catch {
    return 'gone'
  }
}
