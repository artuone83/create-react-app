import { setupServer } from 'msw/node'
import { postsHandlers } from './handlers/posts.handlers'

export const server = setupServer(...postsHandlers)
