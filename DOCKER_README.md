# 🐳 Rodando Manita com Docker

Este projeto está configurado para rodar completamente em Docker com um único comando.

## ⚡ Quick Start (1 Comando)

```bash
docker-compose up
```

Pronto! A aplicação estará rodando em **http://localhost:3000**

---

## 📋 O que Acontece Automaticamente

Quando você executa `docker-compose up`, o seguinte ocorre:

1. **MySQL inicia** e cria o banco de dados `manita_db`
2. **Aplicação aguarda** MySQL ficar pronto (health check)
3. **Dependências são instaladas** (pnpm install)
4. **Migrações são executadas** (drizzle-kit migrate)
5. **Build é feito** (vite build + esbuild)
6. **Servidor inicia** na porta 3000

Tudo é automático — você não precisa fazer nada além de `docker-compose up`

---

## 🔧 Configuração

### Variáveis de Ambiente

O arquivo `.env.docker` contém todas as variáveis necessárias. Para desenvolvimento local, os valores padrão funcionam.

Para **produção**, você deve alterar:
- `JWT_SECRET` — Gere uma chave segura
- `VITE_APP_ID` — Seu ID de aplicação Manus
- `OWNER_OPEN_ID` — Seu OpenID
- Todas as chaves de API

### Banco de Dados

- **Host:** mysql (dentro do Docker) ou localhost (de fora)
- **Porta:** 3306
- **Usuário:** manita_user
- **Senha:** manita_password_123
- **Database:** manita_db

---

## 📦 Comandos Úteis

### Iniciar em Background
```bash
docker-compose up -d
```

### Ver Logs
```bash
docker-compose logs -f app
```

### Parar Containers
```bash
docker-compose down
```

### Remover Dados (Limpar Banco)
```bash
docker-compose down -v
```

### Reconstruir Imagem
```bash
docker-compose build --no-cache
```

### Executar Comando no Container
```bash
docker-compose exec app pnpm test
docker-compose exec app pnpm db:push
```

### Acessar Shell
```bash
docker-compose exec app sh
```

### Acessar MySQL CLI
```bash
docker-compose exec mysql mysql -u manita_user -p manita_db
# Senha: manita_password_123
```

---

## 🐛 Troubleshooting

### Erro: "Port 3000 is already in use"
Mude a porta no `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"  # Agora acesse http://localhost:3001
```

### Erro: "MySQL connection refused"
Aguarde alguns segundos. MySQL leva tempo para iniciar. Os logs mostram quando está pronto:
```bash
docker-compose logs mysql
```

### Erro: "Cannot find module"
Limpe tudo e comece novamente:
```bash
docker-compose down -v
docker-compose build --no-cache
docker-compose up
```

### Erro: "Database does not exist"
As migrações são executadas automaticamente. Se falhar, execute manualmente:
```bash
docker-compose exec app pnpm exec drizzle-kit migrate
```

---

## 🔐 Segurança

### Desenvolvimento Local
Os valores em `.env.docker` são seguros para desenvolvimento local.

### Produção
Antes de fazer deploy:
1. Altere `JWT_SECRET` para uma chave aleatória forte
2. Configure credenciais reais de OAuth
3. Use secrets do Docker para credenciais sensíveis
4. Configure HTTPS com certificados SSL
5. Use variáveis de ambiente do seu servidor

---

## 📚 Estrutura do Projeto

```
manita/
├── client/                 # Frontend React
├── server/                 # Backend Node.js + tRPC
├── drizzle/                # Schema e migrações
├── Dockerfile              # Imagem da aplicação
├── docker-compose.yml      # Orquestração
├── docker-entrypoint.sh    # Script de inicialização
├── .env.docker             # Variáveis de ambiente
└── DOCKER_README.md        # Este arquivo
```

---

## 🚀 Próximos Passos

1. **Customize as variáveis** em `.env.docker` conforme necessário
2. **Teste a aplicação** em http://localhost:3000
3. **Faça seed de dados** se necessário
4. **Deploy em produção** usando Docker Compose ou Kubernetes

---

## 💡 Dicas

- Use `docker-compose logs -f` para monitorar em tempo real
- Use `docker-compose ps` para ver status dos containers
- Use `docker-compose exec` para executar comandos sem entrar no shell
- Use volumes para persistir dados entre reinicializações

---

## 📞 Suporte

Se tiver problemas:
1. Verifique os logs: `docker-compose logs`
2. Confirme que Docker está rodando
3. Verifique se as portas 3000 e 3306 estão disponíveis
4. Limpe tudo: `docker-compose down -v && docker-compose up`
