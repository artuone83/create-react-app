import { Link } from '@tanstack/react-router'
import { PostListItem } from '@/features/posts/components/post-list-item'
import { PostSelectionBar } from '@/features/posts/components/post-selection-bar'
import { PostSelectionProvider } from '@/features/posts/components/post-selection-provider'
import { PostsToolbar } from '@/features/posts/components/posts-toolbar'
import { usePostsPage } from './usePostsPage'

export function PostsPage() {
  const {
    posts,
    selectionKey,
    visibleIds,
    nextPage,
    countLabel,
    emptyLabel,
    nextPageLabel,
  } = usePostsPage()

  return (
    <>
      <PostsToolbar />
      <p className="mb-2 text-sm text-gray-600">{countLabel}</p>
      <PostSelectionProvider key={selectionKey}>
        <PostSelectionBar visibleIds={visibleIds} />
        {posts.length === 0 ? (
          <p>{emptyLabel}</p>
        ) : (
          <ul className="space-y-2">
            {posts.map((post) => (
              <PostListItem key={post.id} post={post} />
            ))}
          </ul>
        )}
      </PostSelectionProvider>
      <Link
        to="/posts"
        search={(prev) => ({ ...prev, page: nextPage })}
        className="underline"
      >
        {nextPageLabel}
      </Link>
    </>
  )
}
