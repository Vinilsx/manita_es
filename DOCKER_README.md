# Manita - Guía Docker

Este proyecto funciona 100% de forma independiente con Docker. No requiere servicios externos.

## Quick Start

```bash
# Clonar el repositorio
git clone <tu-repo-url> manita
cd manita

# Iniciar todo con un solo comando
docker-compose up
```

La aplicación estará disponible en **http://localhost:3000**

## Qué Ocurre Automáticamente

Cuando ejecutas `docker-compose up`:

1. **MySQL 8.0** se inicia y crea la base de datos `manita_db`
2. **La aplicación espera** a que MySQL esté listo (health check)
3. **Se instalan las dependencias** (`pnpm install`)
4. **Se ejecutan las migraciones** (`drizzle-kit migrate`)
5. **Se insertan los datos iniciales** (12 categorías, 50+ subcategorías, 40 ciudades españolas)
6. **El servidor de desarrollo se inicia** con hot-reload en el puerto 3000

Todo es automático — solo necesitas `docker-compose up`.

## Configuración

### Variables de Entorno

El archivo `.env.docker` contiene todas las variables necesarias. Los valores por defecto funcionan para desarrollo local.

| Variable | Valor por defecto | Descripción |
|----------|-------------------|-------------|
| `DATABASE_URL` | `mysql://manita_user:...@mysql:3306/manita_db` | Cadena de conexión MySQL |
| `JWT_SECRET` | `dev-secret-key-change-in-production` | Secreto para firmar JWT |
| `VITE_APP_ID` | `dev-app-id` | Identificador de la aplicación |
| `VITE_APP_TITLE` | `Manita` | Título de la aplicación |
| `VITE_APP_LOGO` | `/logo.png` | Ruta del logo |
| `NODE_ENV` | `development` | Modo del entorno |
| `PORT` | `3000` | Puerto del servidor |

Para **producción**, cambia `JWT_SECRET` por una cadena aleatoria segura.

### Base de Datos

| Propiedad | Valor |
|-----------|-------|
| Host | `mysql` (dentro de Docker) o `localhost` (desde fuera) |
| Puerto | `3306` |
| Usuario | `manita_user` |
| Contraseña | `manita_password_123` |
| Base de datos | `manita_db` |

## Comandos Docker

```bash
# Iniciar en modo desarrollo (con hot-reload)
docker-compose up

# Iniciar en segundo plano
docker-compose up -d

# Reconstruir después de cambios en el código
docker-compose up --build

# Detener todos los servicios
docker-compose down

# Detener y eliminar datos (inicio limpio)
docker-compose down -v

# Ver logs
docker-compose logs -f app

# Acceder a MySQL CLI
docker exec -it manita-mysql mysql -u manita_user -pmanita_password_123 manita_db

# Ejecutar build de producción
docker-compose -f docker-compose.prod.yml up --build
```

## Estructura del Proyecto

```
manita/
├── client/               # Frontend React (Vite + Tailwind CSS)
│   ├── src/
│   │   ├── pages/        # Componentes de página
│   │   ├── components/   # Componentes UI reutilizables
│   │   └── App.tsx       # Rutas
│   └── index.html
├── server/               # Backend Express + tRPC
│   ├── _core/            # Infraestructura del servidor
│   │   ├── index.ts      # Punto de entrada del servidor
│   │   ├── localAuth.ts  # Autenticación JWT local
│   │   └── context.ts    # Contexto tRPC con auth
│   ├── db.ts             # Helpers de consultas a BD
│   ├── routers.ts        # Procedimientos API tRPC
│   └── seed-docker.mjs   # Script de datos iniciales
├── drizzle/              # Esquema y migraciones de BD
│   └── schema.ts         # Definiciones de tablas
├── Dockerfile            # Build multi-stage para producción
├── Dockerfile.dev        # Desarrollo con hot-reload
├── docker-compose.yml    # Orquestación de desarrollo
├── docker-compose.prod.yml # Orquestación de producción
├── .env.docker           # Variables de entorno
└── DOCKER_README.md      # Este archivo
```

## Autenticación

La aplicación usa **autenticación JWT local** (email + contraseña):

- Regístrate en `/login` (pestaña "Registrarse")
- Inicia sesión en `/login` (pestaña "Iniciar Sesión")
- Las sesiones se almacenan como cookies JWT
- No se requiere proveedor OAuth externo

### Hacer un Usuario Admin

Conéctate a MySQL y ejecuta:

```sql
UPDATE users SET role = 'admin' WHERE email = 'tu@email.com';
```

O vía Docker:

```bash
docker exec -it manita-mysql mysql -u manita_user -pmanita_password_123 manita_db \
  -e "UPDATE users SET role = 'admin' WHERE email = 'tu@email.com';"
```

## Funcionalidades

- **Landing page** con 12 categorías de servicio y 50+ subcategorías
- **Asistente multi-paso** para solicitar servicios (categoría, subcategoría, ciudad, descripción)
- **Dashboard profesional** con gestión de leads
- **Sistema de tokens** (los profesionales gastan tokens para desbloquear datos de contacto)
- **Panel de administración** para gestionar usuarios, categorías y tokens
- **Sistema de notificaciones** para nuevos leads y actualizaciones de tokens
- **Selector de ciudades** con 40 ciudades principales de España
- **Diseño responsive** con paleta de colores naranja

## Stack Tecnológico

- **Frontend:** React 19, TypeScript, Tailwind CSS 4, Vite
- **Backend:** Node.js, Express, tRPC
- **Base de datos:** MySQL 8.0, Drizzle ORM
- **Auth:** JWT (email/contraseña local)
- **Contenedor:** Docker, docker-compose

## Solución de Problemas

### Las categorías no aparecen

Si las categorías no aparecen en la landing page, el script de seed puede no haberse ejecutado:

```bash
# Verificar si existen datos de seed
docker exec -it manita-mysql mysql -u manita_user -pmanita_password_123 manita_db \
  -e "SELECT COUNT(*) FROM categories;"

# Re-ejecutar seed manualmente
docker exec -it manita-app node server/seed-docker.mjs
```

### Login devuelve 404

Asegúrate de que el contenedor de la aplicación esté ejecutándose:

```bash
docker-compose ps
docker-compose logs app
```

### Inicio limpio

```bash
docker-compose down -v
docker-compose up --build
```

Esto elimina todos los datos y reconstruye desde cero.

## Notas para Windows

- Usa **Docker Desktop** para Windows
- Asegúrate de que WSL 2 esté habilitado para mejor rendimiento
- Los finales de línea deben ser LF (no CRLF) — configura Git:
  ```bash
  git config core.autocrlf input
  ```
- Si los volúmenes no se sincronizan, reinicia Docker Desktop
