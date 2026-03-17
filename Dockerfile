# Production Dockerfile - Multi-stage build
# Stage 1: Builder
FROM node:22-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm@10.4.1

COPY package.json pnpm-lock.yaml ./
COPY patches ./patches

RUN pnpm install

COPY . .

RUN pnpm build

# Stage 2: Runtime
FROM node:22-alpine

WORKDIR /app

RUN npm install -g pnpm@10.4.1 && \
    apk add --no-cache netcat-openbsd bash curl

# Copy package files and install production dependencies
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
COPY drizzle ./drizzle
COPY server/seed-docker.mjs ./server/seed-docker.mjs

RUN pnpm install --prod

# Copy build output from builder
COPY --from=builder /app/dist ./dist

EXPOSE 3000

# Run migrations, seed data, then start production server
CMD ["sh", "-c", "pnpm exec drizzle-kit migrate && node server/seed-docker.mjs && pnpm start"]
