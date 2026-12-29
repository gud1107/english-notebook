/** Links in KakaoTalk open in its own browser, which has its own storage and where Google refuses to sign in. */
export const IN_KAKAO = /KAKAOTALK/i.test(navigator.userAgent)
export const openOutside = () => {
  window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`
}
