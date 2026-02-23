# Manita - Marketplace de Serviços

## Funcionalidades Principais

- [x] Sistema de autenticação com roles (cliente, profissional, admin) via Manus OAuth
- [x] Catálogo de categorias de serviços com navegação e busca
- [x] Wizard multi-step para clientes solicitarem serviços (categoria, detalhes, localização, contato)
- [x] Dashboard do profissional para visualizar leads disponíveis
- [x] Sistema de tokens: profissionais gastam tokens para desbloquear informações de contato dos leads
- [x] Painel administrativo para gerenciar categorias, profissionais, leads e monitorar a plataforma
- [x] Landing page pública com estilo elegante (paleta laranja/branco)
- [x] Sistema de notificações para alertar profissionais sobre novos leads
- [x] Integração com Google Maps para seleção de localização dos serviços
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
