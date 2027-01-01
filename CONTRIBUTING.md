# Contributing

Thanks for helping with Vayumukhi Dairy. This is a Next.js 15 + Supabase farm app. Please keep changes accurate to the code and keep `pnpm typecheck` green.

## Setup

1. Fork and clone the repository.
2. Install Node.js 20+ and pnpm 9.
3. From the repo root:

```bash
pnpm install
pnpm test
```

Full local app setup (Docker + Supabase) is in [README.md](README.md) and [SETUP.md](SETUP.md). Seed data is synthetic.

## Before you open a pull request

```bash
pnpm lint
pnpm test
pnpm typecheck
```

- Match existing patterns: React Server Components by default, Server Actions for writes, RLS for authorization.
- Do not commit `.env.local`, keys, production farm data, phone numbers, or personal emails.
- Do not change login behaviour unless the pull request is specifically about auth.
- Keep UI on the Pure design tokens in [docs/design-system.md](docs/design-system.md).

## Pull requests

- Use the pull request template.
- Describe what changed and how you verified it.
- Link related issues when there are any.
- CODEOWNERS will request review from `@saradhi0003`.

## Code of conduct

Be respectful. Assume good intent. Keep discussion on the technical change.
