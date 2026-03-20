# Manita - Marketplace de Serviços

## Funcionalidades Principais

- [x] Sistema de autenticação com roles (cliente, profissional, admin) via JWT local
- [x] Catálogo de categorias de serviços com navegação e busca
- [x] Wizard multi-step para clientes solicitarem serviços (categoria, detalhes, localização, contato)
- [x] Dashboard do profissional para visualizar leads disponíveis
- [x] Sistema de tokens: profissionais gastam tokens para desbloquear informações de contato dos leads
- [x] Painel administrativo para gerenciar categorias, profissionais, leads e monitorar a plataforma
- [x] Landing page pública com estilo elegante (paleta laranja/branco)
- [x] Sistema de notificações para alertar profissionais sobre novos leads
- [x] Seletor de cidades para localização dos serviços
- [x] Página de perfil do profissional com bio, categorias e cidades

## Backend / Banco de Dados

- [x] Schema Drizzle com 12 tabelas
- [x] Migração SQL aplicada
- [x] Seed com 12 categorias, 50+ subcategorias e 40 cidades espanholas
- [x] Routers tRPC: auth, categories, cities, requests, leads, tokens, provider, notifications, admin

## Frontend

- [x] Design system elegante com paleta laranja (OKLCH)
- [x] Navbar responsiva com auth-aware navigation
- [x] Footer
- [x] Home (landing page) com hero, categorias, features e CTA duplo
- [x] Página de categorias (/categorias)
- [x] Página de detalhe de categoria (/categorias/:slug)
- [x] Landing page para profissionais (/profesionales)
- [x] Wizard multi-step de solicitação (/solicitar)
- [x] Página de sucesso da solicitação
- [x] Notificações (/notificaciones)
- [x] Dashboard do profissional (/pro/dashboard)
- [x] Leads do profissional (/pro/leads) com modal de desbloqueio
- [x] Perfil do profissional (/pro/perfil)
- [x] Tokens do profissional (/pro/tokens)
- [x] Admin Dashboard (/admin)
- [x] Admin Usuários (/admin/usuarios)
- [x] Admin Categorias (/admin/categorias)
- [x] Admin Solicitudes (/admin/solicitudes)
- [x] Admin Tokens (/admin/tokens)
- [x] Admin Configuração (/admin/configuracion)

## Testes

- [x] 14 testes Vitest passando (auth, categories, RBAC, requests, tokens, notifications)

## Pendente (Próximas versões)

- [ ] Integração de pagamento para compra de tokens (Stripe)
- [ ] Perfil público do profissional com avaliações
- [ ] Sistema de avaliações pós-serviço
- [ ] SEO meta tags dinâmicas por categoria
- [ ] Painel de analytics avançado no admin

## Docker-First Restoration (from commit 76d418e8)
- [x] Restaurar routers.ts completo com todas as funcionalidades do MVP
- [x] Restaurar db.ts com todos os helpers corretos (campos do schema)
- [x] Implementar autenticação local email/senha (substituir Manus OAuth)
- [x] Criar página de login/registro local funcional
- [x] Restaurar categorias, wizard, dashboard pro, admin no frontend
- [x] Corrigir Docker .env e inject-env para rodar sem Manus
- [x] Garantir seed de categorias e cidades funciona em Docker
- [x] Testar todas as funcionalidades em Docker

## Docker Cleanup (latest)
- [x] Corrigir seed-docker.mjs com colunas corretas (province, community vs code, region)
- [x] Atualizar seed-docker.mjs com 12 categorias + 56 subcategorias + 40 cidades
- [x] Corrigir loginMethod varchar(64) → varchar(128) para suportar local:sha256hash
- [x] Remover dependências Manus não usadas (vite-plugin-manus-runtime, @builder.io, @types/google.maps)
- [x] Atualizar Dockerfile.dev e Dockerfile para incluir seed-docker.mjs no CMD
- [x] Atualizar docker-compose.yml para usar env_file em vez de environment inline
- [x] Reescrever DOCKER_README.md sem referências a Manus
- [x] Remover docker-entrypoint.sh obsoleto
- [x] Verificar 14 testes passando
- [x] Verificar zero erros TypeScript

## Migração MySQL → PostgreSQL (Drizzle)
- [x] Remover mysql2, adicionar pg + @types/pg
- [x] Reescrever drizzle/schema.ts com tipos pgTable, pgEnum, serial
- [x] Reescrever server/db.ts com drizzle-orm/node-postgres
- [x] Atualizar drizzle.config.ts para dialect postgresql
- [x] Reescrever seed-docker.mjs para usar pg
- [x] Atualizar docker-compose.yml para PostgreSQL
- [x] Atualizar .env.docker com postgresql:// URL
- [x] Gerar e aplicar novas migrações PostgreSQL
- [x] Rodar 29 testes e corrigir falhas
- [x] Reescrever DOCKER_README.md com instruções PostgreSQL
