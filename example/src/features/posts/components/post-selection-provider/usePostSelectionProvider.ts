import { useReducer } from 'react'
import { postSelectionReducer } from './postSelection.reducer'

export function usePostSelectionProvider() {
  const [selectedIds, dispatch] = useReducer(postSelectionReducer, [])

  return { selectedIds, dispatch }
}
