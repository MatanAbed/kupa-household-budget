import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// מצב רגיל: npm run dev / npm run build
// מצב קובץ יחיד (נפתח בלחיצה כפולה): npm run build:single
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 5000,
  },
  worker: { format: 'es' },
  assetsInclude: ['**/*.gz'],
}))
