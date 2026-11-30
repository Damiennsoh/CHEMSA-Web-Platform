# CHEMSA Web Platform

Member management, communication, events & finance system for the **Chemistry University Students Association (CHEMUSA)** — University of Liberia.

## Repository layout

| Path | Description |
| --- | --- |
| `chemusa-frontend/` | Next.js 14 + TypeScript + Tailwind frontend, Supabase backend. **All application code lives here.** |
| `CHEMUSA_Web_Platform_Proposal_v2.docx` | Client proposal / scope document |
| `scaffold_chemusa.py` | Original project scaffold script |
| `chemusa-frontend-complete.zip` | Early scaffold archive (kept for reference) |

## Quick start

See **`chemusa-frontend/README.md`** for full documentation — tech stack, features, roles, database schema, setup, environment variables, API routes, deployment, and CSV import format.

TL;DR:

```bash
cd chemusa-frontend
pnpm install        # or npm install
# create .env.local with Supabase URL + keys (see .env.local.example)
pnpm dev
```

Database schema + RLS policies: `chemusa-frontend/supabase/schema.sql` (run in Supabase SQL Editor).

## Status

Phase 1 + Phase 2 of the proposal are implemented: member accounts with admin approval, categorized announcements with notifications, events with registration/attendance, income/expenditure finance ledger with member transparency, executive management with term archive, and a document repository — all behind role-based access enforced by Supabase RLS.
