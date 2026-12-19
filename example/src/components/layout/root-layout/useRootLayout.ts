import { useTranslation } from 'react-i18next'
import { NAV_LINKS } from './RootLayout.constants'

export function useRootLayout() {
  const { t } = useTranslation('layout')
  const navLinks = NAV_LINKS.map((link) => ({
    to: link.to,
    label: t(link.labelKey),
  }))

  return { navLinks }
}
