import { use } from 'react'
import { PostSelectionStateContext } from '@/features/posts/components/post-selection-provider/postSelection.context'

// Fails loudly instead of returning a silent default outside the provider
export function usePostSelection() {
  const selectedIds = use(PostSelectionStateContext)
  if (selectedIds === null) {
    throw new Error(
      'usePostSelection must be used inside PostSelectionProvider',
    )
  }

  return selectedIds
}
