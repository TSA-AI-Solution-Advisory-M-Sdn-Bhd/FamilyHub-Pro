import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `define: { 'process.env': process.env }` used to inline the ENTIRE build
// environment into the public JS bundle — any server-side secret that happened
// to be exported at build time shipped to every visitor. Vite already exposes
// VITE_* variables through import.meta.env, which is all this app needs.
export default defineConfig({
  plugins: [react()],
})
