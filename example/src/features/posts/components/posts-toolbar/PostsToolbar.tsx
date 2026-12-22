import { Input } from '@/components/ui/input'
import { usePostsToolbar } from './usePostsToolbar'

export function PostsToolbar() {
  const {
    draft,
    handleDraftChange,
    sort,
    sortOptions,
    handleSortChange,
    labels,
  } = usePostsToolbar()

  return (
    <div className="mb-4 flex flex-wrap items-end gap-4">
      <label className="flex flex-col gap-1">
        {labels.search}
        <Input type="search" value={draft} onChange={handleDraftChange} />
      </label>
      <label className="flex flex-col gap-1">
        {labels.sort}
        <select
          value={sort}
          onChange={handleSortChange}
          className="rounded-md border px-2 py-2"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
