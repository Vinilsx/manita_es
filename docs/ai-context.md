# AI Context

Use this file as the entry point for new sessions. It summarizes the current state of the project and points to the most important places in the codebase.

## What This App Is

Service marketplace application for Spain.

Actors:

- Customer without account: creates public requests
- Provider with account: receives leads and unlocks contact details with tokens
- Admin: operates the platform

## Main User Flows

### Public request creation

Main file:

- `client/src/pages/SolicitarServicio.tsx`

Backend:

- `server/routers.ts` -> `requests.create`
- `server/db.ts` -> `createServiceRequest`

Important rules:

- no login
- name, email, and phone are required
- Spanish phone with fixed `+34`
- images can be attached
- confirmation email is sent

### Provider lead flow

Main files:

- `client/src/pages/pro/Leads.tsx`
- `server/routers.ts` -> `leads.list`, `leads.unlock`, `leads.getUnlocked`
- `server/db.ts` -> `getMatchingLeads`, `unlockLead`, `getUnlockedLeads`

Important rules:

- before unlock: title, description, city, urgency, and images are visible
- after unlock: contact details are visible
- unlock consumes tokens

### Provider onboarding

Main files:

- `server/routers.ts` -> `auth.setupRole`
- `server/db.ts` -> `createProviderProfile`
- `client/src/pages/pro/Perfil.tsx`

Rule:

- only `provider`

## Special Business Rules

### Phones

- Shared helper: `shared/phone.ts`
- Only Spanish phone numbers are accepted
- The frontend displays a fixed `+34`
- The backend normalizes to Spanish E.164

### Moving requests

- Shared helper: `shared/request-routing.ts`
- Current target category: `mudanzas`
- Structured fields:
  - `fromCity`
  - `fromPostalCode`
  - `toCity`
  - `toPostalCode`
- Do not collect full street address

### Images

- Shared rules: `shared/request-images.ts`
- Backend storage: `server/request-images.ts`
- DB table: `serviceRequestImages`
- Limits:
  - 10 images
  - 8MB per file
  - 40MB total

## Search and Location Notes

- City search lives in `server/db.ts` -> `searchCities`
- The search should ignore accents and casing
- Expected examples:
  - `malaga` -> `Malaga`
  - `sevilla` -> `Sevilla`

## Database State

- Current database: PostgreSQL
- ORM: Drizzle
- Main schema: `drizzle/schema.ts`
- Current migration baseline: `drizzle/0000_foamy_falcon.sql`

## Docker State

- Compose uses `public.ecr.aws/docker/library/postgres:16`
- `docker-compose.yml` starts only PostgreSQL by default
- the app container is available behind the `full-stack` profile
- Files:
  - `docker-compose.yml`
  - `docker-compose.prod.yml`

Common commands:

```bash
npm run dev:db
npm run dev:setup
npm run dev
```

## Files To Read First

If a new session needs fast context recovery, read in this order:

1. `README.md`
2. `docs/ai-context.md`
3. `server/routers.ts`
4. `server/db.ts`
5. `drizzle/schema.ts`
6. `client/src/pages/SolicitarServicio.tsx`
7. `client/src/pages/pro/Leads.tsx`

## Current Architecture Notes

- Backend logic is centered in `server/routers.ts` and `server/db.ts`
- Frontend uses tRPC for the main application flows
- Critical validation is split between `shared/` and `server/routers.ts`
- Image upload is still local, not cloud-backed

## Current Risks / Follow-ups

- evaluate future migration of image storage to object storage
- review older strings with broken encoding
- keep seeds and migrations aligned with PostgreSQL
- if more categories later need origin/destination context, reuse the generic route fields already in place

## Branch Context

If a new session starts from scratch, confirm:

- current branch
- PostgreSQL migration status
- whether Docker can bootstrap the app from zero with seed
- whether city search still works without accents
