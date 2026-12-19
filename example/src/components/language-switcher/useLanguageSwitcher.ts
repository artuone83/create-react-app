import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES } from '@/i18n/i18n.constants'

export function useLanguageSwitcher() {
  const { t, i18n } = useTranslation('layout')

  const languages = SUPPORTED_LANGUAGES.map((code) => ({
    code,
    name: LANGUAGE_NAMES[code],
  }))

  // The detector caches the choice in localStorage
  const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    void i18n.changeLanguage(e.target.value)
  }

  return {
    label: t('languageSwitcher.label'),
    languages,
    currentLanguage: i18n.resolvedLanguage,
    handleChange,
  }
}
