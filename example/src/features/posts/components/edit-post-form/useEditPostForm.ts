import { useEffect, type FormEvent } from 'react'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import type { EditPostFormProps } from './EditPostForm.types'
import { useEditPostFormSchema } from './hooks/useEditPostFormSchema'
import { useUpdatePost } from './hooks/useUpdatePost'

export function useEditPostForm({ post }: EditPostFormProps) {
  const { t } = useTranslation(['posts', 'common'])
  const schema = useEditPostFormSchema()
  const { updatePost, error } = useUpdatePost()

  const form = useForm({
    defaultValues: { title: post.title },
    validators: { onChange: schema },
    onSubmit: async ({ value }) => {
      // A failed save shows up through `error`; don't let it escape as an
      // unhandled rejection
      await updatePost({ id: post.id, ...value }).catch(() => undefined)
    },
  })

  // A new schema means a new language: re-run validation so messages already
  // on screen switch too. Valid forms are left alone
  useEffect(() => {
    if (!form.state.isValid) void form.validate('change')
  }, [schema, form])

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void form.handleSubmit()
  }

  return {
    form,
    handleSubmit,
    error,
    labels: {
      title: t('editForm.titleLabel'),
      save: t('common:save'),
    },
  }
}
