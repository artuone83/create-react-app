import { createContext, type ActionDispatch } from 'react'
import type {
  PostSelectionAction,
  PostSelectionState,
} from './postSelection.types'

// Two contexts: a component that only dispatches (a "Clear" button) doesn't
// re-render when the selection changes. `null` means "no provider above"
export const PostSelectionStateContext =
  createContext<PostSelectionState | null>(null)

export const PostSelectionDispatchContext = createContext<ActionDispatch<
  [PostSelectionAction]
> | null>(null)
