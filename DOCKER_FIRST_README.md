# Manita - Docker-First Architecture

Este projeto foi redesenhado com **abordagem Docker-first**, garantindo que rode perfeitamente em Docker localmente sem dependências externas do Manus.

## 🚀 Quick Start

### Pré-requisitos
- Docker Desktop instalado e rodando
- Git

### Iniciar a aplicação

```bash
# 1. Clonar o repositório
git clone seu-repositorio
cd manita

# 2. Iniciar containers
docker-compose up

# 3. Acessar a aplicação
# Frontend: http://localhost:3000
# MySQL: localhost:3306
```

A aplicação iniciará automaticamente com:
- ✅ Banco de dados MySQL rodando
- ✅ Migrações executadas
- ✅ Seed de dados inserido
- ✅ Servidor Node.js rodando em modo desenvolvimento

## 📁 Estrutura Docker

### Arquivos principais

```
Dockerfile          → Build de produção (multi-stage)
Dockerfile.dev      → Build de desenvolvimento (hot-reload)
docker-compose.yml  → Orquestração dev (com volumes)
docker-compose.prod.yml → Orquestração prod (sem volumes)
.env.docker         → Variáveis de ambiente dev
.dockerignore       → Arquivos excluídos do build
```

### Volumes em Desenvolvimento

```yaml
volumes:
  - .:/app                    # Código-fonte (hot-reload)
  - /app/node_modules         # Dependências isoladas
  - /app/dist                 # Build isolado
```

Isso permite que você edite arquivos localmente e veja as mudanças instantaneamente no container.

## 🔧 Configuração

### Variáveis de Ambiente

Todas as variáveis estão em `.env.docker` com valores sensatos para desenvolvimento:

```env
DATABASE_URL=mysql://manita_user:manita_password_123@mysql:3306/manita_db
NODE_ENV=development
JWT_SECRET=dev-secret-key-change-in-production
VITE_APP_ID=dev-app-id
VITE_APP_TITLE=Manita
VITE_APP_LOGO=/logo.png
```

**Importante:** Mude `JWT_SECRET` em produção!

### Banco de Dados

- **Host:** `mysql` (dentro da rede Docker)
- **Porta:** `3306`
- **Usuário:** `manita_user`
- **Senha:** `manita_password_123`
- **Database:** `manita_db`

Acesso local: `mysql://manita_user:manita_password_123@localhost:3306/manita_db`

## 🔐 Autenticação Local

Para desenvolvimento em Docker, a aplicação usa autenticação local (sem Manus OAuth):

1. Acesse http://localhost:3000/login
2. Digite seu email
3. Clique em "Inicia sesión" ou "Crear cuenta"
4. Pronto! Você está autenticado

Esta é uma autenticação simplificada para desenvolvimento. Em produção, integre com Manus OAuth ou outro provedor.

## 📊 Banco de Dados

### Migrações

As migrações são executadas automaticamente ao iniciar:

```bash
# Dentro do container
pnpm exec drizzle-kit migrate
```

### Seed de Dados

O seed é executado automaticamente na primeira inicialização:

```bash
# Insere categorias e cidades
node server/seed-docker.mjs
```

### Acessar MySQL

```bash
# Via Docker
docker-compose exec mysql mysql -u manita_user -p manita_db

# Via cliente local
mysql -h localhost -u manita_user -p manita_db
```

## 🛠️ Desenvolvimento

### Hot-Reload

Qualquer mudança em arquivos `.ts`, `.tsx`, `.css` é refletida instantaneamente:

```bash
# Terminal 1: Iniciar containers
docker-compose up

# Terminal 2: Editar arquivos localmente
# Mudanças aparecem em http://localhost:3000 automaticamente
```

### Logs

```bash
# Ver logs de toda a aplicação
docker-compose logs -f

# Ver logs apenas do app
docker-compose logs -f app

# Ver logs apenas do MySQL
docker-compose logs -f mysql
```

### Parar e Limpar

```bash
# Parar containers
docker-compose down

# Parar e remover volumes (limpar banco de dados)
docker-compose down -v

# Reconstruir imagens
docker-compose build --no-cache
```

## 🧪 Testes

```bash
# Rodar testes Vitest
pnpm test

# Rodar testes em modo watch
pnpm test --watch
```

## 🚢 Produção

### Build de Produção

```bash
# Usar docker-compose.prod.yml
docker-compose -f docker-compose.prod.yml build

# Iniciar com variáveis de produção
docker-compose -f docker-compose.prod.yml up
```

### Variáveis de Produção

Crie um arquivo `.env.prod`:

```env
DATABASE_URL=mysql://user:password@mysql:3306/db
NODE_ENV=production
JWT_SECRET=sua-chave-secreta-super-segura
VITE_APP_ID=seu-app-id
VITE_APP_TITLE=Manita
VITE_APP_LOGO=/logo.png
```

### Dockerfile de Produção

O `Dockerfile` usa multi-stage build:

1. **Builder stage:** Instala deps, faz build
2. **Runtime stage:** Copia apenas o necessário, reduz tamanho da imagem

Resultado: Imagem otimizada e segura para produção.

## 📦 Estrutura da Aplicação

```
manita/
├── client/              # Frontend React
│   ├── src/
│   │   ├── pages/      # Páginas (Home, Login, Dashboard, etc)
│   │   ├── components/ # Componentes reutilizáveis
│   │   └── App.tsx     # Rotas principais
│   └── public/         # Assets estáticos
├── server/             # Backend Node.js
│   ├── routers.ts      # Procedimentos tRPC
│   ├── db.ts           # Helpers de banco de dados
│   ├── local-auth.ts   # Autenticação local
│   └── _core/          # Framework plumbing
├── drizzle/            # Schema e migrações
├── Dockerfile          # Build de produção
├── Dockerfile.dev      # Build de desenvolvimento
└── docker-compose.yml  # Orquestração
```

## 🐛 Troubleshooting

### Erro: "Connection refused"

```bash
# MySQL pode estar demorando para iniciar
# Aguarde 10 segundos e tente novamente
docker-compose up --wait
```

### Erro: "Port 3000 already in use"

```bash
# Mude a porta em docker-compose.yml
ports:
  - "3001:3000"  # Acesse http://localhost:3001
```

### Erro: "Database not found"

```bash
# Limpe volumes e reinicie
docker-compose down -v
docker-compose up
```

### Hot-reload não funciona

```bash
# Verifique se os volumes estão montados
docker-compose exec app ls -la /app

# Reinicie o container
docker-compose restart app
```

## 📚 Recursos Úteis

- **Drizzle ORM:** https://orm.drizzle.team
- **tRPC:** https://trpc.io
- **React:** https://react.dev
- **Tailwind CSS:** https://tailwindcss.com
- **Docker:** https://docs.docker.com

## 🤝 Contribuindo

1. Crie uma branch: `git checkout -b feature/sua-feature`
2. Commit suas mudanças: `git commit -m 'Add feature'`
3. Push para a branch: `git push origin feature/sua-feature`
4. Abra um Pull Request

## 📝 Licença

MIT
