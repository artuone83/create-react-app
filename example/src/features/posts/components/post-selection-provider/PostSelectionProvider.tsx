import type { ReactNode } from 'react'
import {
  PostSelectionDispatchContext,
  PostSelectionStateContext,
} from './postSelection.context'
import { usePostSelectionProvider } from './usePostSelectionProvider'

export function PostSelectionProvider({ children }: { children: ReactNode }) {
  const { selectedIds, dispatch } = usePostSelectionProvider()

  return (
    <PostSelectionStateContext value={selectedIds}>
      <PostSelectionDispatchContext value={dispatch}>
        {children}
      </PostSelectionDispatchContext>
    </PostSelectionStateContext>
  )
}
