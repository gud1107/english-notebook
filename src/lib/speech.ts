export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

let voice: SpeechSynthesisVoice | undefined

function pickVoice() {
  const en = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').startsWith('en'))
  const us = en.filter((v) => v.lang.replace('_', '-') === 'en-US')
  voice = us.find((v) => /natural|google|samantha/i.test(v.name)) ?? us[0] ?? en[0]
}

if (canSpeak) {
  pickVoice()
  // Chrome loads its voices a moment later.
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

export function speak(text: string) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  if (voice) u.voice = voice
  u.rate = 0.85
  speechSynthesis.speak(u)
}
