import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
const entry = (key: string) => fileURLToPath(new URL('./editorial/' + key + '.tsx', import.meta.url))
// A page that doesn't show an interactive exhibit loads neither React nor its datasets.
export default defineConfig({
  envDir: false,
  publicDir: false,
  plugins: [react()],
  build: {
    emptyOutDir: false,
    rolldownOptions: {
      preserveEntrySignatures: 'strict',
      input: { readers: entry('readers'), everyday: entry('everyday') },
      output: { entryFileNames: 'exhibits/[name]-[hash].js', chunkFileNames: 'exhibits/[name]-[hash].js' },
    },
  },
})
