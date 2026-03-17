# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Instalar pnpm
RUN npm install -g pnpm@10.4.1

# Copiar arquivos de dependências e patches PRIMEIRO
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches

# Instalar dependências
RUN pnpm install

# Copiar código-fonte
COPY . .

# Build da aplicação
RUN pnpm build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Instalar pnpm e netcat (para health checks)
RUN npm install -g pnpm@10.4.1 && apk add --no-cache netcat-openbsd

# Copiar arquivos de dependências e patches PRIMEIRO
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches

# Instalar dependências (incluindo dev para drizzle-kit)
RUN pnpm install

# Copiar código-fonte
COPY . .

# Copiar build do stage anterior
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/client/dist ./client/dist

# Copiar entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Expor porta
EXPOSE 3000

# Usar entrypoint script
ENTRYPOINT ["docker-entrypoint.sh"]
