# Security policy

## Supported versions

Security fixes land on the default branch (`main`).

## Reporting a vulnerability

Please report security issues privately through GitHub:

1. Open [Security advisories](https://github.com/saradhi0003/VMD/security/advisories/new) for this repository, or
2. Use GitHub's private vulnerability reporting if it is enabled on the repo.

Do not open a public issue for a vulnerability, leaked key, or farm data exposure.

Include:

- A short description of the issue
- Steps to reproduce
- The affected route, action, or policy if you know it
- Whether the report uses synthetic local data or a live deploy

You should receive an acknowledgement after the report is reviewed. Please give a reasonable window for a fix before any public discussion.

## Scope notes

- This repository's seed data, screenshots, and documented local logins are synthetic sample data.
- Secrets belong in environment variables. Do not paste keys, tokens, or `.env.local` contents into issues or pull requests.
- Authorization is enforced in Postgres RLS (`farm_id = current_farm_id()` and `is_approved()`). UI gates are not the lock.
- MFA is enforced only when `MFA_ENFORCED=true`.
