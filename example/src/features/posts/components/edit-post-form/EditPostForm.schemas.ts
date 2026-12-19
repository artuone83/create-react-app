import type { TFunction } from 'i18next'
import { z } from 'zod'

const TITLE_MIN_LENGTH = 3
const TITLE_MAX_LENGTH = 120

// A factory, not a ready schema: the caller passes `t`, so the schema never
// reaches for the global i18n instance. Keys sit next to the rules they
// describe and are type-checked, placeholders included
export function createEditPostFormSchema(t: TFunction<'posts'>) {
  return z.object({
    title: z
      .string()
      .min(TITLE_MIN_LENGTH, {
        error: t('editForm.errors.titleTooShort', { min: TITLE_MIN_LENGTH }),
      })
      .max(TITLE_MAX_LENGTH, {
        error: t('editForm.errors.titleTooLong', { max: TITLE_MAX_LENGTH }),
      }),
  })
}
