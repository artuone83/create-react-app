import { useTranslation } from 'react-i18next'

export function useHomePage() {
  const { t } = useTranslation('home')

  return {
    title: t('title'),
    // Intl.DateTimeFormat under the hood, in the current language
    today: t('today', { date: new Date() }),
  }
}
