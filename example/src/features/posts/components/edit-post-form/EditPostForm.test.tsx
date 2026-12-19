import { act, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { POSTS } from '@/test/handlers/posts.handlers'
import { apiUrl } from '@/test/apiUrl'
import { renderWithProviders } from '@/test/renderWithProviders'
import { server } from '@/test/server'
import { EditPostForm } from './EditPostForm'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => navigate,
}))

const post = POSTS[0]

describe('EditPostForm', () => {
  beforeEach(() => navigate.mockClear())
  afterEach(() => i18n.changeLanguage('en'))

  it('shows a validation message for a short title', async () => {
    const { user } = renderWithProviders(<EditPostForm post={post} />)

    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), 'Hi')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Title must be at least 3 characters',
    )
  })

  it('translates a visible error when the language changes', async () => {
    const { user } = renderWithProviders(<EditPostForm post={post} />)

    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), 'Hi')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Title must be at least 3 characters',
    )

    await act(() => i18n.changeLanguage('pl'))

    await vi.waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Tytuł musi mieć co najmniej 3 znaki',
      ),
    )
  })

  it('saves the post and redirects', async () => {
    const { user } = renderWithProviders(<EditPostForm post={post} />)

    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), 'A better title')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: '/posts' }),
    )
  })

  it('shows the server error when saving fails', async () => {
    server.use(
      http.patch(
        apiUrl('posts/:id'),
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const { user } = renderWithProviders(<EditPostForm post={post} />)

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('500')
    expect(navigate).not.toHaveBeenCalled()
  })
})
