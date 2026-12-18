import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cvStore, CV_DIR } from './server/cvStore.ts'

export default defineConfig({
  plugins: [react(), cvStore()],
  server: {
    port: 5178,
    strictPort: true,
    // saving a CV must not trigger a page reload
    watch: { ignored: [`**/${CV_DIR}/**`] },
  },
})
