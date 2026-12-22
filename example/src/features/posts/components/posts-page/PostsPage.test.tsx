import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/renderRoute'

describe('PostsPage', () => {
  it('filters the list by the search in the URL', async () => {
    renderRoute('/posts?q=second')

    expect(await screen.findByText('Second post')).toBeInTheDocument()
    expect(screen.queryByText('First post')).not.toBeInTheDocument()
  })

  it('writes the search to the URL after the user stops typing', async () => {
    const { user, router } = renderRoute('/posts')

    await user.type(await screen.findByLabelText('Search posts'), 'first')

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ q: 'first' }),
    )
    expect(await screen.findByText('First post')).toBeInTheDocument()
    expect(screen.queryByText('Second post')).not.toBeInTheDocument()
  })

  it('keeps an opened post in the URL', async () => {
    const { user, router } = renderRoute('/posts')

    // Newest first: post 2 leads the list
    const [newest] = await screen.findAllByRole('listitem')
    await user.click(within(newest).getByRole('button', { name: 'Show post' }))

    expect(await within(newest).findByText('World')).toBeInTheDocument()
    expect(router.state.location.search).toMatchObject({ expanded: 2 })
  })

  it('deletes the selected posts and shows a toast', async () => {
    const { user } = renderRoute('/posts')

    await user.click(
      await screen.findByRole('button', { name: 'Select all on this page' }),
    )
    expect(screen.getByText('2 posts selected')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete selected' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      '2 posts deleted',
    )
    expect(screen.getByText('0 posts selected')).toBeInTheDocument()
  })
})
