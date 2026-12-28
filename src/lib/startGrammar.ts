/** The single HTML file uses src/offline/startGrammar.ts instead (see vite.offline.config.ts). */
export const startGrammar = async (answers: string[]): Promise<Worker> => {
  const worker = new Worker(new URL('./grammarWorker.ts', import.meta.url), { type: 'module' })
  worker.postMessage(answers)
  return worker
}
