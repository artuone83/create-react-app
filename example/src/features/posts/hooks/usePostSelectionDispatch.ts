import { use } from 'react'
import { PostSelectionDispatchContext } from '@/features/posts/components/post-selection-provider/postSelection.context'

export function usePostSelectionDispatch() {
  const dispatch = use(PostSelectionDispatchContext)
  if (dispatch === null) {
    throw new Error(
      'usePostSelectionDispatch must be used inside PostSelectionProvider',
    )
  }

  return dispatch
}
