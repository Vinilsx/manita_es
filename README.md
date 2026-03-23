# Manita ES

Service marketplace for Spain, focused on lead generation and distribution for professionals.

## Product Summary

There are three main actors:

- Customer: creates a service request without creating an account.
- Provider: creates an account, configures a profile, and unlocks leads with tokens.
- Admin: manages users, categories, requests, and tokens.

Main flow:

1. A customer creates a public service request.
2. The system finds matching providers by category/subcategory and city.
3. The provider can review the lead context before unlocking.
4. After unlocking, the provider can see the customer contact details.

## Current Stack

- Frontend: React + Vite + TypeScript
- Backend: Express + tRPC
- Database: PostgreSQL
- ORM: Drizzle ORM
- Auth: local/custom application flow
- Images: local disk upload with metadata stored in the database
- Email: transactional email service behind a provider abstraction

## Run Locally

### Option 1: Full app in Docker

```bash
docker compose down -v --remove-orphans
docker compose up --build
```

### Option 2: Database in Docker and app locally

Start only the database container and run the application locally with `npm`.

Example flow:

```bash
docker compose up postgres
npm install
npm run dev
```

## Important Environment Notes

- The project has been migrated to PostgreSQL.
- Compose uses `public.ecr.aws/docker/library/postgres:16` instead of `postgres:16`.
- The initial seed populates categories, subcategories, and Spanish cities.

## Project Structure

### `client/`

Application frontend.

Important files:

- `client/src/pages/SolicitarServicio.tsx`: public request creation wizard
- `client/src/pages/pro/Leads.tsx`: provider leads listing
- `client/src/pages/pro/Perfil.tsx`: provider profile, category, and city setup
- `client/src/pages/admin/`: admin area

### `server/`

Backend, business rules, and data access.

Important files:

- `server/routers.ts`: main tRPC router
- `server/db.ts`: data access layer
- `server/email.ts`: transactional email sending
- `server/request-images.ts`: image upload and persistence flow
- `server/request-rate-limit.ts`: hardening for public endpoints
- `server/seed-docker.mjs`: initial database seed

### `drizzle/`

Database schema and migrations.

Important files:

- `drizzle/schema.ts`: main schema definition
- `drizzle/0000_foamy_falcon.sql`: current PostgreSQL baseline

### `shared/`

Validation helpers and shared constants used by frontend and backend.

Important files:

- `shared/phone.ts`: Spanish phone validation and normalization
- `shared/request-images.ts`: image upload rules
- `shared/request-routing.ts`: postal code and route-context rules

## Core Business Rules

- Only providers can create platform accounts.
- Customers create requests without authentication.
- Name, email, and primary phone are required on requests.
- Phone numbers must be Spanish and use the `+34` prefix.
- A request can include up to 10 images.
- Title, description, and images are visible before unlock.
- Contact details are only visible after unlock.
- For `Mudanzas`, the request must include:
  - origin city
  - origin postal code
  - destination city
  - destination postal code

## Data Model Highlights

Core entities:

- `users`
- `providerProfiles`
- `categories`
- `subcategories`
- `cities`
- `serviceRequests`
- `serviceRequestImages`
- `leadUnlocks`
- `tokenTransactions`
- `reviews`
- `notifications`

## Current Status

Delivered:

- provider-only account creation
- required Spanish phone validation
- request confirmation email
- image upload on public requests
- lead preview before unlock
- moving request route context with structured origin/destination
- public endpoint hardening with rate limiting
- main migration from MySQL to PostgreSQL while keeping Drizzle

## Known Constraints

- Images are still stored locally; production should eventually move to object storage.
- Some older strings may still contain encoding issues.
- The seed must remain compatible with the PostgreSQL schema and baseline.

## Recommended Next Docs

- `docs/ai-context.md`: direct summary for new AI sessions
- `todo.md`: backlog and operational notes
