import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, normalizePath } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const local = (file: string) => fileURLToPath(new URL(file, import.meta.url))
const foundation = normalizePath(local('./apps/web/src/foundation.css'))

export default defineConfig({
  build: {
    assetsDir: 'experience-assets',
    rolldownOptions: {
      input: local('./window.html'),
      output: {
        codeSplitting: {
          // Stable world data is shared by several app surfaces. Let it cache independently.
          groups: [
            {
              // Shared first-view icons would otherwise require a separate transfer per glyph.
              name: 'workspace-icons',
              test: /\/lucide-react\/dist\/esm\/icons\/(arrow-(left|right|up)|panel-left|send|cpu|search|x|chevron-(down|right)|rotate-ccw-clock|plus|blocks|cloud|compass|users?-round|wrench|settings|play|pause|mic|refresh-cw|shield-check|volume-2|audio-lines|image)\.mjs$/,
              includeDependenciesRecursively: false,
            },
            {
              name: 'public-settings',
              test: /\/landing\/content\/explore-(discovery-data|demo-copy\.en)\.ts$/,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
  publicDir: 'apps/web/public',
  envDir: false,
  resolve: {
    alias: {
      '@nimiplatform/storefront-ui/core': local('./packages/storefront-ui/src/core.ts'),
      '@nimiplatform/storefront-ui': local('./packages/storefront-ui/src/index.ts'),
      '@nimiplatform/home-shell-ui': local('./packages/home-shell-ui/src/index.ts'),
    },
  },
  plugins: [
    {
      name: 'experience-styles',
      enforce: 'pre',
      // Keep independent demonstration styles. Exclude unrelated routes and resolve
      // the two private workspace styles from their local snapshots.
      load(id) {
        if (id.split('?')[0] !== foundation) return
        return readFileSync(foundation, 'utf8')
          .replace('@import "tailwindcss";', '@import "tailwindcss" source(none);')
          .replace(
            /^@import "(?:\.\/pages\/developers-story|@nimiplatform\/kit\/auth\/styles)\.css";$/gm,
            '',
          )
          .replace(
            /@nimiplatform\/(home-shell-ui|storefront-ui)\/styles\.css/g,
            '../../../packages/$1/src/styles.css',
          )
          .concat('\n@source "../../../packages/storefront-ui/src/**/*.{ts,tsx}";\n')
      },
    },
    react(),
    tailwindcss(),
  ],
})
