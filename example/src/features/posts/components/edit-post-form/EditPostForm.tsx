import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { EditPostFormProps } from './EditPostForm.types'
import { useEditPostForm } from './useEditPostForm'

export function EditPostForm(props: EditPostFormProps) {
  const { form, handleSubmit, error, labels } = useEditPostForm(props)

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <form.Field name="title">
        {(field) => (
          <div className="space-y-1">
            <label htmlFor={field.name}>{labels.title}</label>
            <Input
              id={field.name}
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              aria-invalid={!field.state.meta.isValid}
            />
            {!field.state.meta.isValid && (
              <p role="alert" className="text-sm text-red-600">
                {field.state.meta.errors.map((err) => err?.message).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error.message}
        </p>
      )}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" disabled={isSubmitting}>
            {labels.save}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
