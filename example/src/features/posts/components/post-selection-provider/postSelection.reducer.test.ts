import { describe, expect, it } from 'vitest'
import { postSelectionReducer } from './postSelection.reducer'

describe('postSelectionReducer', () => {
  it('toggles a post in and out of the selection', () => {
    const selected = postSelectionReducer([], { type: 'toggled', id: 1 })
    expect(selected).toEqual([1])

    expect(postSelectionReducer(selected, { type: 'toggled', id: 1 })).toEqual(
      [],
    )
  })

  it('selects all given posts, replacing the selection', () => {
    expect(
      postSelectionReducer([3], { type: 'allSelected', ids: [1, 2] }),
    ).toEqual([1, 2])
  })

  it('clears the selection', () => {
    expect(postSelectionReducer([1, 2], { type: 'cleared' })).toEqual([])
  })
})
