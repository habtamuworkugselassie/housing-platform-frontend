import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import autoTranslate from './vite/autoTranslate.js'

/**
 * Kept separate from vite.config.js: the app config runs the marketing prerender plugin, which
 * has no place in a test run.
 */
export default defineConfig({
  // Pages are compiled for the tests as they are for the site, with every piece of template text
  // going through $tr (vite/autoTranslate.js), so a test exercises what a visitor gets.
  plugins: [vue({ template: { compilerOptions: { nodeTransforms: [autoTranslate().nodeTransform] } } })],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') }
  },
  test: {
    environment: 'jsdom',
    globals: false,
    include: ['src/**/*.{test,spec}.{ts,js}'],
    setupFiles: ['./vitest.setup.ts'],
    clearMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/features/purchase/**/*.{ts,vue}']
    }
  }
})
