# SGPM

Sistema de Gestión de Planes de Mejoramiento (SGPM)

## Descripción

SGPM es una aplicación full-stack desarrollada para la Universidad Santo Tomás (USTA) que soporta el flujo completo de creación, asignación, seguimiento y aprobación de planes de mejora académica.

El proyecto integra:
- Backend con `Node.js`, `TypeScript`, `Express` y `TypeORM`
- Frontend con `Astro`, `React` y componentes interactivos
- Base de datos local con `SQLite`
- Envío de correos con `Nodemailer` y Gmail SMTP
- Gestión de roles y permisos: `Admin`, `Decano`, `Director` y `Docente`

## Funcionalidades principales

- Autenticación y autorización de usuarios
- Registro y gestión de planes de mejora
- Gestión de incidencias y evidencias de actividades académicas
- Flujo de aprobaciones para planes de mejora
- Envío de notificaciones por correo y dentro del sistema
- Auditoría de acciones de usuarios
- Dashboard con métricas y estado de planes

## Estructura del proyecto

Raíz del repositorio:

- `Backend-main/` — API REST, lógica de negocio, entidades, middleware y scripts auxiliares
- `FrontAstro-main/` — Interfaz web, páginas, componentes y estilos
- `COMO_EJECUTAR.md` — Guía extendida para ejecutar el proyecto localmente
- `.gitignore` — Reglas para excluir archivos sensibles y dependencias

### Backend-main

- `src/controllers` — Controladores de rutas
- `src/routes` — Definición de endpoints
- `src/services` — Lógica de negocio y reglas de la aplicación
- `src/entities` — Modelos de datos para la base de datos
- `src/middleware` — Autenticación y validación
- `src/schemas` — Schemas de validación con Zod
- `src/config` — Configuración de envíos de correo
- `src/database` — Configuración de conexión a SQLite
- `src/scripts` — Scripts para datos iniciales y administración

### FrontAstro-main

- `src/pages` — Páginas del sitio web
- `src/components` — Componentes reutilizables
- `src/layouts` — Layouts y estructura de la aplicación
- `src/lib` — Utilidades y conexión a la API
- `src/styles` — Estilos globales y diseño

## Tecnologías

- `Node.js` + `TypeScript`
- `Express`
- `TypeORM`
- `SQLite`
- `Astro`
- `React`
- `Tailwind CSS` (si aplica en el frontend)
- `Nodemailer`
- `Zod` para validación de datos

## Requisitos previos

- Node.js v18 o superior
- `pnpm` para el backend
- `npm` para el frontend

## Instalación y ejecución

### 1. Backend

```bash
cd Backend-main
pnpm install
```

Copiar o crear el archivo `.env` en `Backend-main/` con las variables necesarias:

```env
NODE_ENV=development
PORT=3000
JWT_SECRET=<tu_secreto>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<correo>
SMTP_PASS=<contrasena_aplicacion>
EMAIL_FROM=SGPM <correo>
ADMIN_EMAIL=<correo_admin>
FRONTEND_URL=http://localhost:4321
```

Iniciar el backend:

```bash
pnpm dev
```

### 2. Frontend

```bash
cd FrontAstro-main
npm install
npm run dev
```

Abrir el navegador en:

- Backend: `http://localhost:3000`
- Frontend: `http://localhost:4321`

## Scripts útiles

Desde `Backend-main/`:

- `npx ts-node src/scripts/seed-roles.ts` — Crear roles iniciales
- `npx ts-node src/scripts/create-decano.ts` — Crear usuario Decano de prueba
- `npx ts-node src/scripts/create-test-user.ts` — Añadir usuarios de prueba

## Base de datos

- Se utiliza `SQLite` con un archivo local generado automáticamente.
- El archivo de base de datos habitual es `Backend-main/sgpm.db`.
- No se debe subir este archivo al repositorio.

## Seguridad y buenas prácticas

No incluir en GitHub:

- Archivos `.env`
- Base de datos local `sgpm.db`
- Carpeta de uploads `Backend-main/uploads/`
- Dependencias locales `node_modules/`

El repositorio ya contiene un `.gitignore` para excluir estos archivos.

## Cómo contribuir

1. Crear una rama nueva para tu funcionalidad o corrección:

```bash
git checkout -b feature/nombre-funcionalidad
```

2. Realizar los cambios
3. Hacer commit con un mensaje claro
4. Enviar a la rama `main` del repositorio remoto

## Repositorio remoto

https://github.com/JuanJoseTorresM/SGPM-.git

## Contacto

Desarrollado por Juan José Torres.

Para dudas o ajustes, utiliza los issues del repositorio o contacta directamente al autor.
