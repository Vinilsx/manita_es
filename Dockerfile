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

# Copiar apenas o necessário do builder
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
COPY drizzle ./drizzle

# Instalar apenas dependências de produção
RUN pnpm install --prod

# Copiar build do builder
COPY --from=builder /app/dist ./dist

EXPOSE 3000

# Migrations + Start
CMD ["sh", "-c", "pnpm exec drizzle-kit migrate && pnpm start"]
