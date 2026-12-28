/** True in the single HTML file (`npm run build:html`), which has no server: no accounts, alarms or league players. */
export const OFFLINE = import.meta.env.MODE === 'offline'
