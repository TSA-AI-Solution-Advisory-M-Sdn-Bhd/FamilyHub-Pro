import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Define global constant replacements
  define: {
    // This helps libraries that expect process.env.NODE_ENV to exist
    'process.env': process.env
  }
})