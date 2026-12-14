/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { lanSync } from './server/lanSync.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), lanSync()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
