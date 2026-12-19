import { beforeAll, describe, expect, it } from 'vitest'
import { i18n } from './i18n'

describe('i18n plurals', () => {
  beforeAll(() => i18n.loadLanguages('pl'))

  it.each([
    [1, 'Showing 1 post'],
    [5, 'Showing 5 posts'],
  ])('English: %i', (count, expected) => {
    expect(i18n.getFixedT('en', 'posts')('list.count', { count })).toBe(
      expected,
    )
  })

  // Polish has four plural forms; Intl.PluralRules picks the right one
  it.each([
    [1, 'Wyświetlono 1 post'],
    [3, 'Wyświetlono 3 posty'],
    [5, 'Wyświetlono 5 postów'],
    [22, 'Wyświetlono 22 posty'],
  ])('Polish: %d', (count, expected) => {
    expect(i18n.getFixedT('pl', 'posts')('list.count', { count })).toBe(
      expected,
    )
  })
})
