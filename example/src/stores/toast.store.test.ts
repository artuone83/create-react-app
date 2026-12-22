import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useToastActions } from '@/hooks/useToastActions'
import { useToasts } from '@/hooks/useToasts'

describe('toast store', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('shows a toast and dismisses it after a few seconds', () => {
    const { result } = renderHook(() => ({
      toasts: useToasts(),
      actions: useToastActions(),
    }))

    act(() => result.current.actions.show('Post saved'))
    expect(result.current.toasts).toMatchObject([{ message: 'Post saved' }])

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(result.current.toasts).toEqual([])
  })

  it('starts every test with an empty store', () => {
    const { result } = renderHook(() => useToasts())

    expect(result.current).toEqual([])
  })
})
