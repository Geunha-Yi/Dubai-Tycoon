import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  base: '/Dubai-Tycoon/', // Add this for GitHub Pages deployment
  plugins: [vue()],
})
