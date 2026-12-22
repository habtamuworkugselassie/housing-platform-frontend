import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import prerenderMarketingPages from './vite/prerender.js'
import expoDatesPlugin from './vite/expoDates.js'
import autoTranslate from './vite/autoTranslate.js'

// Optional, dev server only: where to fetch uploaded files (logos, photos) from. Set
// DEV_UPLOADS_ORIGIN in .env.development.local when the local backend runs against a copy of
// production data, whose files live on the production server and not in the local uploads
// folder. Unset, uploads come from the local backend like every other /api call.
const devUploadsOrigin = loadEnv('development', process.cwd(), '').DEV_UPLOADS_ORIGIN

// Every piece of text written in a template is made translatable at compile time, so none of it
// can be left in English by mistake. See vite/autoTranslate.js.
const translate = autoTranslate()

export default defineConfig({
  define: {
    // vue-i18n compiles messages with new Function() unless JIT mode is on; JIT keeps the
    // runtime free of eval so the Content-Security-Policy can forbid it.
    __INTLIFY_JIT_COMPILATION__: true,
  },
  plugins: [vue({ template: { compilerOptions: { nodeTransforms: [translate.nodeTransform] } } }), translate.plugin, expoDatesPlugin(), prerenderMarketingPages()],
  optimizeDeps: {
    // Avoid pre-bundle stripping named re-exports (e.g. createHead) from @unhead/vue on Vite 6
    exclude: ['@unhead/vue', 'unhead'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  build: {
    // Don't fail on TypeScript errors during build
    // Errors will be shown but won't stop the build
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false
  },
  server: {
    port: 3000,
    proxy: {
      // Listed before '/api': the first matching prefix wins.
      ...(devUploadsOrigin
        ? { '/api/v1/uploads': { target: devUploadsOrigin, changeOrigin: true } }
        : {}),
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  },
  preview: {
    port: parseInt(process.env.PORT || '3000', 10),
    host: '0.0.0.0',
    strictPort: false
  }
})
