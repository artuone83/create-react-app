import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { server } from './server'

beforeAll(async () => {
  // Fail any test that hits an endpoint without a handler
  server.listen({ onUnhandledFrame: 'error' })
  // Tests run in English, whatever the machine's language, with every
  // namespace loaded up front so no component suspends
  await i18n.changeLanguage('en')
  await i18n.loadNamespaces(['common', 'home', 'layout', 'posts'])
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
