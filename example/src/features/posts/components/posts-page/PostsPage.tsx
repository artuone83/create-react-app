import { Link } from '@tanstack/react-router'
import { usePostsPage } from './usePostsPage'

export function PostsPage() {
  const { posts, nextPage, countLabel, nextPageLabel } = usePostsPage()

  return (
    <>
      <p className="mb-2 text-sm text-gray-600">{countLabel}</p>
      <ul className="space-y-2">
        {posts.map((post) => (
          <li key={post.id} className="rounded-md border p-3">
            {post.title}
          </li>
        ))}
      </ul>
      <Link to="/posts" search={{ page: nextPage }} className="underline">
        {nextPageLabel}
      </Link>
    </>
  )
}
