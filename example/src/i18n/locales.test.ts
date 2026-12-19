import { describe, expect, it } from 'vitest'

// Every translation file, keyed by path: '../locales/pl/posts.json'
const LOCALE_FILES = import.meta.glob<Record<string, unknown>>(
  '../locales/*/*.json',
  { eager: true, import: 'default' },
)

// Inside a namespace: area → group → purpose (editForm.errors.titleTooShort)
const MAX_KEY_DEPTH = 3

// camelCase, plus the plural suffix i18next adds: count_one, count_few
const KEY_SEGMENT_PATTERN = /^[a-z][a-zA-Z]*(_(zero|one|two|few|many|other))?$/

// Words that say nothing about where or why a text is used
const VAGUE_KEY_SEGMENTS = [
  'text',
  'txt',
  'string',
  'str',
  'msg',
  'misc',
  'other',
  'stuff',
  'temp',
  'tmp',
]

function collectKeyPaths(value: unknown, path: string[] = []): string[][] {
  if (typeof value !== 'object' || value === null) return [path]
  return Object.entries(value).flatMap(([key, child]) =>
    collectKeyPaths(child, [...path, key]),
  )
}

const keys = Object.entries(LOCALE_FILES).flatMap(([file, content]) =>
  collectKeyPaths(content).map((path) => ({
    file: file.replace('../locales/', ''),
    namespace: file.split('/').at(-1)?.replace('.json', ''),
    path,
    key: path.join('.'),
  })),
)

describe('translation keys', () => {
  it('nest at most three levels', () => {
    const tooDeep = keys
      .filter(({ path }) => path.length > MAX_KEY_DEPTH)
      .map(({ file, key }) => `${file}: ${key}`)

    expect(tooDeep).toEqual([])
  })

  it('are camelCase words, without numbers', () => {
    const malformed = keys
      .filter(({ path }) =>
        path.some((segment) => !KEY_SEGMENT_PATTERN.test(segment)),
      )
      .map(({ file, key }) => `${file}: ${key}`)

    expect(malformed).toEqual([])
  })

  it('use descriptive names', () => {
    const vague = keys
      .filter(({ path }) =>
        path.some((segment) =>
          VAGUE_KEY_SEGMENTS.includes(segment.replace(/_\w+$/, '')),
        ),
      )
      .map(({ file, key }) => `${file}: ${key}`)

    expect(vague).toEqual([])
  })

  it("don't repeat the namespace", () => {
    const repeated = keys
      .filter(({ namespace, path }) => path[0] === namespace)
      .map(({ file, key }) => `${file}: ${key}`)

    expect(repeated).toEqual([])
  })
})
