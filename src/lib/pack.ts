/** Small helpers for data that has to fit into text. */
const through = async (data: Uint8Array<ArrayBuffer>, step: ReadableWritablePair<Uint8Array<ArrayBuffer>, BufferSource>) =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(step)).arrayBuffer())

/** The gzip format carries a checksum, so `gunzip` fails when a part of the data is missing or changed. */
export const gzip = (data: Uint8Array<ArrayBuffer>) => through(data, new CompressionStream('gzip'))
export const gunzip = (data: Uint8Array<ArrayBuffer>) => through(data, new DecompressionStream('gzip'))

export const toBase64 = (data: Uint8Array) => {
  let s = ''
  for (const byte of data) s += String.fromCharCode(byte)
  return btoa(s)
}
/** For addresses: no characters with a special meaning. */
export const toUrl64 = (data: Uint8Array) => toBase64(data).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const fromUrl64 = (text: string) => fromBase64(text.replace(/-/g, '+').replace(/_/g, '/'))
export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
