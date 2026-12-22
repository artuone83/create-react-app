export type PostSelectionState = readonly number[]

export type PostSelectionAction =
  | { type: 'toggled'; id: number }
  | { type: 'allSelected'; ids: readonly number[] }
  | { type: 'cleared' }
