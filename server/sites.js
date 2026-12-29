// The four study sites share one account. The others forward /api to this project (see their vercel.json),
// so the browser only ever talks to the site it is on, and each site has its own sign-in cookie.
export const SITES = {
  english: 'https://english-notebook-cyan.vercel.app',
  cote: 'https://cote-practice-iota.vercel.app',
  thought: 'https://daily-thought-tau.vercel.app',
  interview: 'https://interview-practice-orcin.vercel.app',
}
/** Sites that keep their whole record in one save. The English record has its own table (`progress`). */
export const SAVE_APPS = ['cote', 'thought', 'interview']
