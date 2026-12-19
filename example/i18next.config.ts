import { defineConfig } from 'i18next-cli'

export default defineConfig({
  locales: ['en', 'pl'],
  extract: {
    input: ['src/**/*.{ts,tsx}'],
    ignore: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/routeTree.gen.ts'],
    output: 'src/locales/{{language}}/{{namespace}}.json',
    primaryLanguage: 'en',
    defaultNS: 'common',
    // Keys built in constants (NAV_LINKS) never appear in a t() call
    preservePatterns: ['layout:nav.*'],
  },
  types: {
    input: ['src/locales/en/*.json'],
    output: 'src/i18n/i18next.d.ts',
    resourcesFile: 'src/i18n/resources.d.ts',
  },
})
