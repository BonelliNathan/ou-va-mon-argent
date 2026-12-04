import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { BASE_PATH, SITE_URL } from './site.config.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Chemin de base et adresse publique : voir site.config.mjs (une seule source).
  base: BASE_PATH,
  define: { __SITE_URL__: JSON.stringify(SITE_URL) },
  build: {
    rolldownOptions: {
      output: {
        // Découpe : React, Recharts (+ d3) et motion dans des fichiers séparés, mieux mis en cache.
        codeSplitting: {
          groups: [
            { name: 'recharts', test: /node_modules[\\/](recharts|d3-|victory-vendor|es-toolkit|immer|@reduxjs|react-redux|reselect|decimal\.js)/ },
            { name: 'motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
