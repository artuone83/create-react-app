# Example project

The app built in the five-part article: Vite, TypeScript, TanStack Router and Query, Tailwind CSS v4 and shadcn/ui, ky and Zod, TanStack Form, Vitest with Testing Library and MSW, i18next, and Zustand for the one piece of state that belongs in a store. Filters, sorting and UI toggles live in the URL. It talks to [JSONPlaceholder](https://jsonplaceholder.typicode.com/) (set in `.env`).

```bash
npm install
npm run dev          # start the dev server
npm run build        # type-check and build
npm run lint         # ESLint and i18next-cli lint
npm run test:run     # all tests once
npm run i18n:check   # translation files, types and status, for CI
```

Each part of the article explains one layer of this project: [Setup](../01-setup.md), [Architecture](../02-architecture.md), [Testing](../03-testing.md), [Multi-language](../04-multi-language.md), [State management](../05-state-management.md).
