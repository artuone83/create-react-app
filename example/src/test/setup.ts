import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { server } from './server'

// Use __mocks__/zustand.ts: every store resets after each test
vi.mock('zustand')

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
