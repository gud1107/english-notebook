import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { localApi } from './server/dev.js'

export default defineConfig({ plugins: [react(), localApi()] })
