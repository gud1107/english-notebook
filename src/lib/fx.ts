import { getProgress } from './store'

let audio: AudioContext | undefined
let combo = 0

/** One soft bell-like tone. */
function tone(freq: number, at: number, length: number, volume: number, type: OscillatorType = 'sine') {
  if (!audio) return
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  const start = audio.currentTime + at
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain).connect(audio.destination)
  osc.start(start)
  osc.stop(start + length)
}

function play(ok: boolean) {
  try {
    audio ??= new AudioContext()
    void audio.resume()
    if (ok) {
      // A rising chord that climbs a little with every answer in a row.
      const base = 523.25 * 2 ** (Math.min(combo - 1, 7) / 12)
      ;[1, 1.26, 1.498, 2].forEach((x, i) => tone(base * x, i * 0.07, 0.45, 0.14))
    } else {
      tone(262, 0, 0.22, 0.12, 'triangle')
      tone(208, 0.12, 0.3, 0.12, 'triangle')
    }
  } catch {
    /* sound is a bonus */
  }
}

/** Sound and vibration for an answer. Returns how many were right in a row. */
export function react(ok: boolean): number {
  combo = ok ? combo + 1 : 0
  if (getProgress().settings.fx) {
    play(ok)
    navigator.vibrate?.(ok ? 35 : [30, 60, 30])
  }
  return combo
}

/** One gentle tone: close, try again. Does not end a run of right answers. */
export function nudge() {
  if (!getProgress().settings.fx) return
  try {
    audio ??= new AudioContext()
    void audio.resume()
    tone(440, 0, 0.3, 0.12)
    tone(523.25, 0.12, 0.35, 0.1)
  } catch {
    /* sound is a bonus */
  }
  navigator.vibrate?.(20)
}

export const resetCombo = () => {
  combo = 0
}
