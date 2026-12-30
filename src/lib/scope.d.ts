export interface RecordKind {
  name: string
  count: string
  /** 언제, 얼마나 남는지 한 줄 */
  keep: string
  /** 기록마다 남은 때. 없으면 날짜가 남지 않는 종류다 */
  times?: (number | string)[]
}
export interface Place {
  online: boolean
  name: string
  status: string
}
export interface Span {
  first: number
  last: number
  total: number
  per: number
  start: number
  days: number
  rows: { on: boolean[]; days: number }[]
}
export function timeOf(v: number | string): number
export function spanOf(kinds: Pick<RecordKind, 'times'>[], now?: number): Span | null
export function placeOf(place: Place): { way: ('on' | 'wait' | 'off')[]; say: string; ask?: 'login' | 'move' }
export function headline(span: Span | null, now?: number): string
export function scopePanel(options: {
  kinds: RecordKind[]
  place: Place
  here?: string
  never?: string
  login?: () => void
  move?: () => void
  button?: string
  now?: number
}): HTMLElement
export function toLogin(): void
