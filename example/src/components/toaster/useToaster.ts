import { useTranslation } from 'react-i18next'
import { useToastActions } from '@/hooks/useToastActions'
import { useToasts } from '@/hooks/useToasts'

export function useToaster() {
  const { t } = useTranslation('layout')
  const toasts = useToasts()
  const { dismiss } = useToastActions()

  return { toasts, dismiss, dismissLabel: t('toaster.dismiss') }
}
