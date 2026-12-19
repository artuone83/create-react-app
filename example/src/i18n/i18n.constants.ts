export const SUPPORTED_LANGUAGES = ['en', 'pl'] as const

export const DEFAULT_LANGUAGE = 'en'

export const DEFAULT_NAMESPACE = 'common'

export const LANGUAGE_STORAGE_KEY = 'language'

// Each language is listed in its own name, so a reader can always find theirs
export const LANGUAGE_NAMES = {
  en: 'English',
  pl: 'Polski',
} as const satisfies Record<(typeof SUPPORTED_LANGUAGES)[number], string>
