import { Button } from '@/components/ui/button'
import type { PostSelectionBarProps } from './PostSelectionBar.types'
import { usePostSelectionBar } from './usePostSelectionBar'

export function PostSelectionBar(props: PostSelectionBarProps) {
  const { hasSelection, isPending, selectAll, clear, handleDelete, labels } =
    usePostSelectionBar(props)

  return (
    <div className="mb-2 flex items-center gap-2 text-sm">
      <span>{labels.count}</span>
      <Button onClick={selectAll}>{labels.selectAll}</Button>
      {hasSelection && (
        <>
          <Button onClick={clear}>{labels.clear}</Button>
          <Button
            className="rounded-md border border-red-600 px-3 py-2 text-red-600"
            onClick={handleDelete}
            disabled={isPending}
          >
            {labels.delete}
          </Button>
        </>
      )}
    </div>
  )
}
