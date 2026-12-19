import { describe, expect, it } from 'vitest'
import { capitalize } from './capitalize'

describe('capitalize', () => {
  it('uppercases the first letter', () => {
    expect(capitalize('first post')).toBe('First post')
  })

  it('leaves an empty string alone', () => {
    expect(capitalize('')).toBe('')
  })
})
