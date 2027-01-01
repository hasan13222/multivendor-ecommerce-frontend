import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Only imported when Eco AI is first opened. Without this the dev server finds them then, and
  // reloads the page, which closes the chat.
  optimizeDeps: { include: ['ai', '@ai-sdk/react'] },
  build: {
    rollupOptions: {
      output: {
        // Split the big libraries into their own long-cached chunks, so the app's own
        // code stays small and a release doesn't make visitors re-download them.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules\/@stripe\//.test(id)) return 'stripe'
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|@remix-run)\//.test(id)) return 'react'
          if (/node_modules\/(@reduxjs|redux|react-redux|immer|reselect)\//.test(id)) return 'redux'
          return undefined
        },
      },
    },
  },
})
