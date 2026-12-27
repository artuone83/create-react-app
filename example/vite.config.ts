import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ mode, isPreview }) => {
  // Without this, a build with no .env passes but ships an app with no API address
  const needsEnv = mode !== 'test' && !isPreview
  if (needsEnv && !loadEnv(mode, import.meta.dirname).VITE_API_URL) {
    throw new Error('VITE_API_URL is missing. Copy env.template to .env')
  }

  return {
    plugins: [
      // Must come before the React plugin
      tanstackRouter({ target: 'react', autoCodeSplitting: true }),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          // Long-lived vendor chunks: an app deploy doesn't invalidate them
          codeSplitting: {
            groups: [
              {
                name: 'react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              },
              { name: 'tanstack', test: /node_modules[\\/]@tanstack[\\/]/ },
              {
                name: 'i18n',
                test: /node_modules[\\/](i18next|react-i18next|i18next-[^\\/]+)[\\/]/,
              },
            ],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      // Fixed here so tests don't depend on anyone's .env
      env: { VITE_API_URL: 'https://jsonplaceholder.typicode.com/' },
      // Lets Testing Library clean up the DOM after each test by itself
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      coverage: {
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/test/**', 'src/routeTree.gen.ts', 'src/main.tsx'],
      },
    },
  }
})
