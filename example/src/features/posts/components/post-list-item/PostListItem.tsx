import type { PostListItemProps } from './PostListItem.types'
import { usePostListItem } from './usePostListItem'

export function PostListItem(props: PostListItemProps) {
  const {
    title,
    body,
    isExpanded,
    isCompact,
    isSelected,
    toggleExpanded,
    toggleSelected,
    labels,
  } = usePostListItem(props)

  return (
    <li className={`rounded-md border ${isCompact ? 'p-1 text-sm' : 'p-3'}`}>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={toggleSelected}
          aria-label={labels.select}
        />
        <span className="flex-1">{title}</span>
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={toggleExpanded}
          className="text-sm underline"
        >
          {labels.toggle}
        </button>
      </div>
      {isExpanded && <p className="mt-2 text-gray-600">{body}</p>}
    </li>
  )
}
