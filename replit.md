# [Project name]

_Replace the heading above with the project's name, and this line with one sentence describing what this app does for users._

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only, non-interactive)
- `pnpm --filter @workspace/db run generate` — generate a new Drizzle migration after schema changes
- `pnpm --filter @workspace/db run migrate` — apply pending migrations to the database (safe for CI/CD; auto-stamps baseline on first run against pre-existing schemas)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

- When Darren says "copy one app and reskin it": clone an existing deal app (e.g. VTNAM Sports or Ethereal.AI) as the starting point, keep all core features working (enquiry forms, pitch-deck access, CRM lead capture, admin), and only change branding/content for the new deal. This is the core model for launching new deal pages — don't rebuild from scratch or drop features.
- Marketing copy (positioning, services, addresses, bios) must come from the real core website spartancapital.com.au — never invent placeholder details. Spartan Capital is a corporate advisor (never "promoter").

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
