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

Request timing:

- The customer now provides a deadline range instead of a single preferred date.
- The range is limited to the next 6 months.
- The start and end dates can be the same day.
- The end date is stored so the platform can later classify requests as open or expired.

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
docker compose --profile full-stack down -v --remove-orphans
docker compose --profile full-stack up --build
```

### Option 2: Database in Docker and app locally

Recommended development flow. Start only the database container and run the application locally with `npm`.

Example flow:

```bash
cp .env.example .env
npm install
npm run dev:db
npm run dev:setup
npm run dev
```

Stop the local database:

```bash
npm run dev:db:down
```

Useful database commands:

```bash
npm run db:migrate
npm run db:seed
npm run db:push
```

If you still want the full stack in Docker for debugging:

```bash
docker compose --profile full-stack up --build
```

## Development Notes

- `docker-compose.yml` starts only PostgreSQL by default.
- The app service is still available behind the `full-stack` Compose profile.
- Local `npm run dev` is cross-platform and works on Windows via `cross-env`.
- Drizzle commands now load `.env` automatically through `drizzle.config.ts`.
- Seed commands also load `.env` automatically.

## Runtime Logging

The backend now includes a minimal structured logger for important runtime events.

Current logging coverage includes:

- server startup and fallback port selection
- HTTP request logging with request id, status code, duration, and IP
- database initialization failures
- provider auth failures
- public request creation
- request confirmation email success/failure
- lead unlock events
- uncaught exceptions and unhandled rejections

Use `LOG_LEVEL` in `.env` to control verbosity.

Example:

```bash
LOG_LEVEL=warn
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
- `client/src/pages/SolicitudSuccess.tsx`: request success and confirmation view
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
- `shared/request-deadline.ts`: deadline range validation, formatting, and internal urgency derivation
- `shared/request-images.ts`: image upload rules
- `shared/request-routing.ts`: postal code and route-context rules

## Core Business Rules

- Only providers can create platform accounts.
- Customers create requests without authentication.
- Name, email, and primary phone are required on requests.
- Contact name must be a valid person name and cannot contain digits.
- The request contact flow now requires:
  - email
  - email confirmation
  - preferred contact method (`email`, `phone`, or `whatsapp`)
  - SMS verification of the primary phone before final submission
- Phone numbers must be Spanish and use the `+34` prefix.
- A request can include up to 10 images.
- A request must include a deadline range (`deadlineStartDate` and `deadlineEndDate`).
- Deadline dates must be within the next 6 months.
- The end date may be the same day as the start date.
- The end date cannot be earlier than the start date.
- Title, description, and images are visible before unlock.
- Contact details are only visible after unlock.
- Urgency is no longer chosen manually by the customer and is not exposed in the public flow.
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
- `phoneVerifications`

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
- deadline range flow replacing the old single preferred date
- success-page prefetch to avoid flashing partial confirmation content
- removal of urgency selection from the public request form and visible request flows
- contact verification flow with email confirmation, preferred contact method, and SMS phone verification
- same-day deadline support for start and end dates

## Known Constraints

- Images are still stored locally; production should eventually move to object storage.
- Some older strings may still contain encoding issues.
- The seed must remain compatible with the PostgreSQL schema and baseline.
- `drizzle/0001_request_deadline_range.sql` must be applied after the PostgreSQL baseline when bootstrapping an existing local database.
- `drizzle/0002_secret_alex_power.sql` must also be applied for contact preference and phone verification support.

## Recommended Next Docs

- `docs/ai-context.md`: direct summary for new AI sessions
- `todo.md`: backlog and operational notes
