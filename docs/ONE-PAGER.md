# Vayumukhi Dairy: farm management on a real stack

A web and mobile app that helps a small dairy farm track daily work, with a short AI farm check each day.

Built by Raghu Ramaraju · [github.com/saradhi0003](https://github.com/saradhi0003)

Personal project · **Live** · **Next**

Printable version: [one-pager.html](one-pager.html) · [one-pager.png](one-pager.png)

## What it is

An owner portal and a worker portal for running a small dairy: daily records, tasks and a short AI-written daily farm check, with sign-in and per-farm data separation built in.

## The idea

A small dairy records two milkings a day, animal health, feed, sales, and costs. Paper notebooks and chat threads lose litres, hide a sick cow, and leave the owner reconciling numbers after the fact. Workers need a few large buttons; the owner needs a live ledger that stays farm-scoped.

## How it works

1. **Record.** Workers log daily farm activity from a phone.
2. **Store.** Data is saved per farm with row-level security.
3. **Check.** A scheduled job writes a short AI daily farm check.
4. **Notify.** The owner gets updates by email or WhatsApp when those channels are configured.

## Key features

- **Owner and worker views.** Separate screens for the owner and for farm workers.
- **Simple sign-in.** Workers sign in with a name and PIN. Owners sign in with email and password; magic link and Google are also on the owner login page. MFA is optional and enforced only when `MFA_ENFORCED=true`.
- **Daily AI check.** A scheduled, durable job summarizes the farm's day when Inngest and a model provider are configured.
- **Approval gate.** New accounts that are not owner-provisioned wait for owner approval and read no farm rows until then.
- **Mobile shell.** The same app wraps as an iOS and Android shell.
- **Bring your own model.** The model layer can use a hosted or self-hosted LLM, and falls back to a regex parser when no provider is set.

## Tech stack

- Next.js 15 + TypeScript
- Tailwind
- Supabase (Auth, Postgres, Storage)
- Inngest
- Claude (optional; DeepSeek or a self-hosted OpenAI-compatible server also work)
- Capacitor
- Vercel

## Demo

Live site: [https://vmd-nu.vercel.app](https://vmd-nu.vercel.app)

Local seed logins and screenshots in this repository use synthetic sample data only.

## Live vs next

**Live today**

- Web app on Vercel
- Owner and worker portals
- Daily farm check job in the codebase (runs when Inngest keys are set)

**Next**

- Native app store packaging
- Self-hosted model as a production default (the Colab / OpenAI-compatible path already exists in `infra/colab/`)
