import '@fontsource/andika/latin-400.css'
import '@fontsource/andika/latin-700.css'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './styles.css'
import './scope.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { takeSeed } from './components/Transfer'
import { OFFLINE } from './lib/offline'
import { initPush } from './lib/push'
import { initStore } from './lib/store'
import { initSync } from './lib/sync'

initStore()
if (!OFFLINE) {
  initSync()
  initPush()
}
const news = await takeSeed()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App news={news} />
  </StrictMode>,
)
