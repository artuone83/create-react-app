import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PostSelectionProvider } from '@/features/posts/components/post-selection-provider'
import { usePostSelection } from './usePostSelection'
import { usePostSelectionDispatch } from './usePostSelectionDispatch'

describe('usePostSelection', () => {
  it('reads and changes the selection inside the provider', () => {
    const { result } = renderHook(
      () => ({
        selectedIds: usePostSelection(),
        dispatch: usePostSelectionDispatch(),
      }),
      { wrapper: PostSelectionProvider },
    )

    act(() => result.current.dispatch({ type: 'toggled', id: 7 }))

    expect(result.current.selectedIds).toEqual([7])
  })

  it('throws outside the provider', () => {
    expect(() => renderHook(() => usePostSelection())).toThrow(
      'usePostSelection must be used inside PostSelectionProvider',
    )
  })
})
