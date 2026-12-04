import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig({
  build: { sourcemap: false },
  esbuild: { drop: ['console', 'debugger'] },
  plugins: [
    react(),
  ],
})
