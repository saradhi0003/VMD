# Vayumukhi Dairy

Farm operations for a family dairy: milk, herd, sales, and worker logs in one Next.js app, with Postgres row-level security as the lock.

[![Tests](https://github.com/saradhi0003/VMD/actions/workflows/test.yml/badge.svg)](https://github.com/saradhi0003/VMD/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/demo-vmd--nu.vercel.app-173a5c)](https://vmd-nu.vercel.app)

**Live demo:** [https://vmd-nu.vercel.app](https://vmd-nu.vercel.app)

<!-- walkthrough: pending real-app recording -->

[![One-page overview](docs/one-pager.png)](docs/ONE-PAGER.md)

## The idea / problem

A small dairy records two milkings a day, animal health, feed, sales, and costs. Paper notebooks and chat threads lose litres, hide a sick cow, and leave the owner reconciling numbers after the fact. Workers in the shed need a few large buttons; the owner needs a live ledger that stays farm-scoped.

This repo is that ledger: a public marketing site, an owner workspace, and a worker workspace, backed by one farm-scoped Postgres database.

## Architecture

```mermaid
flowchart LR
  subgraph clients [Clients]
    Marketing["Marketing /"]
    Owner["Owner /owner"]
    Worker["Worker /worker"]
    Mobile["Capacitor iOS and Android"]
  end

  subgraph app [Next.js 15 on Vercel]
    MW["Middleware: session, role, approval, MFA"]
    RSC["React Server Components"]
    SA["Server Actions"]
    API["Route handlers"]
  end

  subgraph data [Supabase]
    Auth["Auth"]
    PG["Postgres plus RLS"]
    Store["Storage"]
  end

  Jobs["Inngest jobs"]
  LLM["LLM chain with regex fallback"]
  WA["WhatsApp Cloud API"]

  Marketing --> RSC
  Owner --> MW
  Worker --> MW
  Mobile --> MW
  MW --> RSC
  RSC --> PG
  SA --> PG
  SA --> Auth
  SA --> Store
  API --> Jobs
  Jobs --> PG
  Jobs --> LLM
  Jobs --> WA
```

Key decisions:

- **RLS is authorization.** Every farm table is scoped by `farm_id = current_farm_id()` and `is_approved()`. UI gates only explain a denial; a raw API call with a pending token still reads zero rows.
- **Server Actions are the write API.** Each mutation checks `requireOwner()` / `requireWorker()`, parses with Zod, writes, records an audit row, then emits a best-effort Inngest event.
- **Service-role code re-checks the caller.** Jobs, webhooks, and audit inserts bypass RLS, so they verify the JWT and approval again in `@/lib/guard`.
- **LLM and jobs never block a log.** Missing Inngest keys are swallowed. With no model provider, voice and assistant entry fall back to a regex parser.
- **One web app, two shells.** Capacitor loads the hosted Next.js app, so mobile ships the same RLS and screens as the browser.

More detail: [ARCHITECTURE.md](ARCHITECTURE.md).

## Features

- **Marketing site** at `/` for the farm's public pages.
- **Owner workspace** at `/owner`: today dashboard, production, herd, sales, expenses, reminders, daily farm-check findings, assistant, notifications, and team access.
- **Worker workspace** at `/worker`: milk, feed, health, and wash logs, plus scan and voice prefill.
- **Owner sign-in** with email and password; magic link and Google are also on the login page. **Worker sign-in** is name plus PIN.
- **Approval gate.** New accounts that are not owner-provisioned land `pending` and read no farm rows until an owner approves them at `/owner/team`.
- **Append-only ledgers** for milk, sales, and expenses; corrections use a reversing row.
- **Optional daily farm-check** via Inngest, with findings the owner can dismiss. WhatsApp and SMTP notify only when those keys are set.
- **LLM chain** (self-hosted OpenAI-compatible server, DeepSeek, Anthropic) with a regex fallback when no provider is configured. DeepSeek is text-only, so photo scans skip it.
- **PWA install** and a Capacitor shell that loads the hosted web app. See [mobile/README.md](mobile/README.md).

Screenshots below use the local stack and synthetic seed data.

| Marketing | Owner dashboard | Worker home |
|---|---|---|
| ![Marketing landing](docs/screenshots/marketing.png) | ![Owner dashboard](docs/screenshots/owner-dashboard.png) | ![Worker home](docs/screenshots/worker-home.png) |

| Herd | Owner login |
|---|---|
| ![Herd records](docs/screenshots/owner-herd.png) | ![Owner login](docs/screenshots/owner-login.png) |

## Quickstart

Offline unit tests need no keys and no database:

```bash
pnpm install
pnpm test
```

Full app against local Supabase (Docker required). Seed data is synthetic: farm `Vayumukhi Dairy`, named animals, and demo logins.

```bash
pnpm install
pnpm db:test:up                 # Postgres :54322, API :54321, applies migrations
pnpm exec supabase status       # copy the API URL, anon key, and service_role key
cp .env.example .env.local      # paste those three values
cp .env.test.example .env.test  # same keys, for seed + E2E
# Local login hint (production leaves these unset and keeps the live demo account):
# NEXT_PUBLIC_DEMO_OWNER_EMAIL=owner@example.test
# NEXT_PUBLIC_DEMO_OWNER_PASSWORD=farm-demo-1
pnpm db:test:seed               # owner + worker auth users
pnpm db:demo:seed               # synthetic milk, sales, expenses, reminders
pnpm dev                        # http://localhost:3000
```

Local demo logins (synthetic, local stack only):

- Owner: `/owner/login` · `owner@example.test` / `farm-demo-1`
- Worker: `/worker/login` · `Suresh` / `123456`

The live site at [vmd-nu.vercel.app](https://vmd-nu.vercel.app) keeps its existing owner hint unless `NEXT_PUBLIC_DEMO_OWNER_EMAIL` and `NEXT_PUBLIC_DEMO_OWNER_PASSWORD` are set on that deploy.

LLM, Inngest, WhatsApp, and SMTP keys are optional. See [SETUP.md](SETUP.md).

## Tech stack

| Layer | Choice |
|---|---|
| App | Next.js 15 (App Router, React Server Components), TypeScript, Tailwind CSS |
| UI | "Pure" design system: navy / blue / white; Instrument Serif, Schibsted Grotesk, Spline Sans Mono |
| Data | Supabase Auth, Postgres with RLS, Storage, Realtime |
| Jobs | Inngest |
| LLM | OpenAI-compatible server, DeepSeek, or Anthropic Claude; regex fallback |
| Mobile | Capacitor iOS and Android shell around the hosted web app |
| Hosting | Vercel |
| Tests | Vitest, Playwright, Lighthouse |

## Testing

```bash
pnpm lint            # Next.js ESLint for apps/web
pnpm test            # Vitest, offline: extract fallback, provider chain, guard, upload allow-list
pnpm typecheck       # tsc across the workspace
pnpm test:e2e        # Playwright owner/worker flows (needs local Supabase + pnpm dev)
```

CI ([`.github/workflows/test.yml`](.github/workflows/test.yml)) runs `pnpm lint`, `pnpm test`, `pnpm typecheck`, and `pnpm build` on push and pull request. Mobile APK/iOS builds stay on the existing tag and manual workflows. More detail: [TESTING.md](TESTING.md).

## Security and privacy

- Sample and synthetic data only in this repository's seed scripts, screenshots, and local demo logins. Do not commit production farm records, keys, or personal contact details.
- Secrets live in environment variables only. Copy [`.env.example`](.env.example); never commit `.env.local`. The service-role key stays on the server.
- Approval, farm isolation, and role checks are compiled into RLS. A pending or disabled account reads nothing, including through PostgREST.
- MFA (TOTP) is enforced only when `MFA_ENFORCED=true`.
- The LLM may draft a finding or parse a scan. It does not grant access or write a row without a confirmed server action.
- Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Roadmap

- Record a real-app walkthrough and add it to this README.
- Package signed store builds (Play Store AAB and a signed iOS install). Current mobile workflows produce a debug-signed APK and an unsigned iOS compile.
- Run Playwright end-to-end tests in CI. Today CI covers lint, unit tests, typecheck, and production build.

## One-pager

- Markdown: [docs/ONE-PAGER.md](docs/ONE-PAGER.md)
- Printable HTML: [docs/one-pager.html](docs/one-pager.html)
- Image: [docs/one-pager.png](docs/one-pager.png)

## License

[MIT](LICENSE)
