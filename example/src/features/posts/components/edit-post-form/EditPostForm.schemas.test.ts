import { beforeAll, describe, expect, it } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { createEditPostFormSchema } from './EditPostForm.schemas'

describe('createEditPostFormSchema', () => {
  beforeAll(() => i18n.loadLanguages('pl'))

  it('accepts a valid title', () => {
    const schema = createEditPostFormSchema(i18n.getFixedT('en', 'posts'))

    expect(schema.safeParse({ title: 'A good title' }).success).toBe(true)
  })

  it.each([
    ['en', 'Title must be at least 3 characters'],
    ['pl', 'Tytuł musi mieć co najmniej 3 znaki'],
  ])('rejects a short title in %s', (language, message) => {
    const schema = createEditPostFormSchema(i18n.getFixedT(language, 'posts'))

    const result = schema.safeParse({ title: 'Hi' })

    expect(result.error?.issues[0]?.message).toBe(message)
  })
})
