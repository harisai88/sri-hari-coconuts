import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(async () => ({
  root: 'client',
  plugins: [react(), ...(process.env.SINGLE ? [(await import('vite-plugin-singlefile')).viteSingleFile()] : [])],
  build: { outDir: process.env.SINGLE ? '../preview' : '../dist', emptyOutDir: true },
  server: { port: 5173, fs: { allow: ['..'] }, proxy: { '/api': 'http://localhost:3000' } }
}))
