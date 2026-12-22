import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useDensity } from '@/hooks/useDensity'

export function useDensitySwitch() {
  const { t } = useTranslation('layout')
  const navigate = useNavigate()
  const density = useDensity()
  const isCompact = density === 'compact'

  // Same page, one search param changed; replace, so Back skips UI toggles
  const toggle = () =>
    void navigate({
      to: '.',
      search: (prev) => ({
        ...prev,
        density: isCompact ? 'comfortable' : 'compact',
      }),
      replace: true,
    })

  return { isCompact, toggle, label: t('densitySwitch.compact') }
}
