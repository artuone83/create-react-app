import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import resourcesToBackend from 'i18next-resources-to-backend'
import { initReactI18next } from 'react-i18next'
import {
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
} from './i18n.constants'

void i18n
  .use(LanguageDetector)
  // Vite turns this dynamic import into one small chunk per language and
  // namespace, so only what the current page needs is downloaded
  .use(
    resourcesToBackend(
      (language: string, namespace: string) =>
        import(`../locales/${language}/${namespace}.json`),
    ),
  )
  .use(initReactI18next)
  .init({
    supportedLngs: SUPPORTED_LANGUAGES,
    fallbackLng: DEFAULT_LANGUAGE,
    // pl-PL and en-GB load pl and en
    load: 'languageOnly',
    defaultNS: DEFAULT_NAMESPACE,
    ns: [DEFAULT_NAMESPACE],
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    // React already escapes what it renders
    interpolation: { escapeValue: false },
  })

// Screen readers, spell checkers and CSS :lang() read the page language
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
})

export { i18n }
