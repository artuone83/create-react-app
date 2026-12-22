import type {
  PostSelectionAction,
  PostSelectionState,
} from './postSelection.types'

// A plain function: every way the selection can change, in one place, and
// testable without React. Actions describe what happened, not what to set
export function postSelectionReducer(
  state: PostSelectionState,
  action: PostSelectionAction,
): PostSelectionState {
  switch (action.type) {
    case 'toggled':
      return state.includes(action.id)
        ? state.filter((id) => id !== action.id)
        : [...state, action.id]
    case 'allSelected':
      return [...action.ids]
    case 'cleared':
      return []
  }
}
