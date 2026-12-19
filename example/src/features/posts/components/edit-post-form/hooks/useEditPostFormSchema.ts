import { useTranslation } from 'react-i18next'
import { createEditPostFormSchema } from '../EditPostForm.schemas'

// `t` changes when the language changes, so the schema is rebuilt with the
// new messages. The React Compiler memoizes the rest of the time
export function useEditPostFormSchema() {
  const { t } = useTranslation('posts')

  return createEditPostFormSchema(t)
}
