# Example project

The app built in the four-part article: Vite, TypeScript, TanStack Router and Query, Tailwind CSS v4 and shadcn/ui, ky and Zod, TanStack Form, Vitest with Testing Library and MSW, and i18next. It talks to [JSONPlaceholder](https://jsonplaceholder.typicode.com/) (set in `.env`).

```bash
npm install
npm run dev          # start the dev server
npm run build        # type-check and build
npm run lint         # ESLint and i18next-cli lint
npm run test:run     # all tests once
npm run i18n:check   # translation files, types and status, for CI
```

Each part of the article explains one layer of this project: [Setup](../01-setup.md), [Architecture](../02-architecture.md), [Testing](../03-testing.md), [Multi-language](../04-multi-language.md).
