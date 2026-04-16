# SGPM - Guía Completa para Ejecutar el Proyecto Localmente

> **SGPM** = Sistema de Gestión de Planes de Mejoramiento  
> Proyecto para la Universidad Santo Tomás (USTA)

---

## ¿Qué tiene este proyecto?

El proyecto tiene **dos partes separadas** que deben ejecutarse al mismo tiempo:

| Parte | Carpeta | Tecnología | Puerto |
|---|---|---|---|
| **Backend** (API) | `Backend-main/` | Node.js + TypeScript + Express | `3000` |
| **Frontend** (UI) | `FrontAstro-main/` | Astro + React + Tailwind | `4321` |

---

## REQUISITOS PREVIOS

Antes de empezar, asegúrate de tener instalado:

- **Node.js** v18 o superior → https://nodejs.org
- **pnpm** (gestor de paquetes del backend) → instálalo con:
  ```bash
  npm install -g pnpm
  ```
- **npm** (viene con Node.js, lo usa el frontend)

Para verificar que todo está instalado:
```bash
node -v
pnpm -v
npm -v
```

---

## PASO 1 — Configurar el Backend

### 1.1 Entrar a la carpeta del backend
```bash
cd Backend-main
```

### 1.2 Instalar dependencias
```bash
pnpm install
```

### 1.3 Crear el archivo `.env`

En la carpeta `Backend-main/` debe existir un archivo llamado `.env`.  
Si no existe, créalo con este contenido exacto:

```env
NODE_ENV=development
PORT=3000

# Base de datos SQLite - no necesita configuración adicional

JWT_SECRET=518f2437610b0ad653b10342a48180a2313d8b38177b0f8d88853a88e040cc8007b77543e1e73b993eb235fda67a5ec393c82d2aa0de922f38e1784d63fde383

# Gmail SMTP (Nodemailer) — No requiere verificación DNS
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tucorreo@gmail.com
SMTP_PASS=xxxx xxxx xxxx xxxx

EMAIL_FROM=SGPM <tucorreo@gmail.com>
ADMIN_EMAIL=admin@usantoto.edu.co
FRONTEND_URL=http://localhost:4321
```

> **IMPORTANTE:** Nunca subas el archivo `.env` a Git. Contiene secretos.

### 1.4 Ejecutar el backend en modo desarrollo
```bash
pnpm dev
```

Si todo va bien, verás en la consola algo como:
```
✅ Base de datos conectada
🚀 Servidor corriendo en http://localhost:3000
```

Para verificar que funciona, abre en el navegador:  
→ http://localhost:3000/api/health  
Debe responder: `{ "status": "OK", "message": "SGPM API is running" }`

---

## PASO 2 — Configurar el Frontend

Abre **otra terminal** (no cierres la del backend).

### 2.1 Entrar a la carpeta del frontend
```bash
cd FrontAstro-main
```

### 2.2 Instalar dependencias
```bash
npm install
```

### 2.3 Ejecutar el frontend en modo desarrollo
```bash
npm run dev
```

Verás algo como:
```
🚀 astro dev
  Local    http://localhost:4321/
```

Abre el navegador en → http://localhost:4321

---

## BASE DE DATOS

### ¿Qué base de datos usa?

El proyecto usa **SQLite**. SQLite es una base de datos que se guarda en un **archivo local**, no necesita instalar ningún servidor de base de datos (como MySQL o PostgreSQL).

### ¿Dónde está el archivo?

Una vez que ejecutes el backend por primera vez, se crea automáticamente el archivo:
```
Backend-main/sgpm.db
```

### ¿Cómo se crean las tablas?

En modo `development`, TypeScript ORM (**TypeORM**) crea y actualiza las tablas **automáticamente** al iniciar el servidor (`synchronize: true`). No necesitas correr migraciones manualmente.

### ¿Cuáles son las tablas del sistema?

| Tabla | Descripción |
|---|---|
| `roles` | Roles del sistema (Admin, Decano, Director, Docente) |
| `users` | Usuarios del sistema |
| `school` | Facultades/escuelas de la universidad |
| `incidencias` | Incidencias reportadas por docentes |
| `planes_mejora` | Planes de mejoramiento creados por directores |
| `plan_acciones` | Acciones dentro de un plan de mejora |
| `evidencias` | Archivos/evidencias subidas a las acciones |
| `aprobaciones` | Registro de aprobaciones/rechazos de planes |
| `notifications` | Notificaciones del sistema |
| `audit_log` | Registro de auditoría de acciones |
| `login_history` | Historial de inicios de sesión |

### ¿Cómo ver la base de datos?

Puedes abrir el archivo `sgpm.db` con herramientas gratuitas como:
- **DB Browser for SQLite** → https://sqlitebrowser.org (recomendado, tiene interfaz visual)
- Extensión **SQLite Viewer** en VS Code

---

## DATOS INICIALES (SEED)

La primera vez que ejecutes el proyecto, la base de datos estará vacía. Debes poblarla con datos iniciales.

### Paso 1 — Crear los roles del sistema

Desde la carpeta `Backend-main/`:
```bash
npx ts-node src/scripts/seed-roles.ts
```

Esto crea los 4 roles: **Admin, Decano, Director, Docente**

### Paso 2 — Crear el usuario Decano de prueba

```bash
npx ts-node src/scripts/create-decano.ts
```

Crea el usuario:
- **Email:** `decano@usantoto.edu.co`
- **Contraseña:** `decano123`
- **Rol:** Decano

> **Nota:** Este script requiere que ya exista al menos una facultad en la tabla `school`. Si no hay ninguna, primero crea una desde el panel de Admin.

---

## ROLES Y PERMISOS

El sistema tiene 4 tipos de usuario, cada uno con acceso diferente:

| Rol | ¿Qué puede hacer? |
|---|---|
| **Admin** | Gestionar usuarios, facultades y configuración del sistema |
| **Decano** | Aprobar o rechazar planes de mejora de su facultad |
| **Director** | Crear planes de mejora, asignarlos a docentes |
| **Docente** | Ver sus planes asignados, subir evidencias, reportar incidencias |

---

## SERVICIO DE CORREOS (Gmail SMTP con Nodemailer)

### ¿Para qué sirve?

El sistema envía correos electrónicos automáticamente cuando ocurren eventos importantes, por ejemplo:
- Un plan es aprobado o rechazado
- Se asigna un plan a un docente
- Notificaciones del sistema
- Bienvenida a usuarios nuevos (incluye su contraseña temporal)

### ¿Cómo funciona?

Se usa **Nodemailer** con el servidor SMTP de **Gmail**. Nodemailer es una librería de Node.js que permite enviar correos usando cualquier servidor de correo. En este caso se conecta al SMTP de Gmail (`smtp.gmail.com`, puerto 587) usando una cuenta de Google dedicada al sistema.

El flujo es:
1. El sistema construye el correo (remitente, destinatario, asunto, cuerpo HTML)
2. Nodemailer lo entrega al servidor SMTP de Gmail
3. Gmail lo envía al destinatario final

### Cuenta de Gmail del sistema

| Campo | Valor |
|---|---|
| **Correo** | `sgpmsantoto@gmail.com` |
| **Contraseña de la cuenta** | `USTATUNJA8600*` |
| **Verificación en dos pasos** | ✅ Activada (Google Authenticator) |

> **IMPORTANTE:** La contraseña que va en el `.env` **NO es esta contraseña**. Es una **Contraseña de Aplicación** diferente que genera Google. Ver siguiente sección.

### ¿Qué es una Contraseña de Aplicación y por qué se necesita?

Google, por seguridad, no permite que aplicaciones externas usen la contraseña normal de una cuenta con verificación en dos pasos. En su lugar, genera una **Contraseña de Aplicación**: una clave de 16 caracteres exclusiva para esa app.

**Para obtenerla o consultarla:**
1. Entra a Gmail con la cuenta `sgpmsantoto@gmail.com` y la contraseña `USTATUNJA8600*`
2. Abre la app **Google Authenticator** en el celular para el código de verificación en dos pasos
3. Ve a → https://myaccount.google.com/apppasswords
4. Ahí verás la contraseña de aplicación creada para el SGPM (formato: `xxxx xxxx xxxx xxxx`)
5. Cópiala en el `.env` como valor de `SMTP_PASS`

### Configuración en el `.env`

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=sgpmsantoto@gmail.com
SMTP_PASS=xxxx xxxx xxxx xxxx   ← aquí va la contraseña de aplicación, NO la contraseña normal
EMAIL_FROM=SGPM <sgpmsantoto@gmail.com>
```

### ¿Qué pasa si no lo configuro?

**No pasa nada grave.** El sistema sigue funcionando normalmente. Simplemente los correos no se envían y verás este mensaje en la consola del backend:
```
⚠️  SMTP_USER / SMTP_PASS no configurados. Los emails no se enviarán.
```

## ENDPOINTS DE LA API

La API corre en `http://localhost:3000`. Todos los endpoints empiezan con `/api/`.

| Ruta | Descripción |
|---|---|
| `GET /api/health` | Verificar que el servidor está corriendo |
| `POST /api/auth/login` | Iniciar sesión |
| `POST /api/auth/register` | Registrar usuario |
| `/api/plans` | Gestión de planes de mejora |
| `/api/acciones` | Acciones de un plan |
| `/api/evidencias` | Evidencias (archivos) |
| `/api/incidencias` | Incidencias reportadas |
| `/api/aprobaciones` | Flujo de aprobaciones |
| `/api/notifications` | Notificaciones |
| `/api/schools` | Facultades |
| `/api/director` | Endpoints específicos del rol Director |
| `/api/decano` | Endpoints específicos del rol Decano |
| `/api/docentes` | Endpoints específicos del rol Docente |
| `/api/auditoria` | Logs de auditoría |
| `/api/dashboard` | Datos del dashboard |

---

## ARCHIVOS SUBIDOS (EVIDENCIAS)

Los archivos que los docentes suben como evidencias se guardan localmente en:
```
Backend-main/uploads/
```

Esta carpeta se crea automáticamente cuando alguien sube el primer archivo.

---

## ESTRUCTURA DE CARPETAS (RESUMEN)

```
Finish_FIN/
├── Backend-main/          ← API en Node.js + TypeScript
│   ├── src/
│   │   ├── controllers/   ← Lógica de cada endpoint
│   │   ├── routes/        ← Definición de rutas HTTP
│   │   ├── services/      ← Lógica de negocio
│   │   ├── entities/      ← Modelos de la base de datos
│   │   ├── middleware/     ← Autenticación, validaciones
│   │   ├── schemas/       ← Validación de datos con Zod
│   │   ├── config/        ← Configuración de email
│   │   ├── database/      ← Configuración de la BD (SQLite)
│   │   └── scripts/       ← Scripts utilitarios (seed, crear usuarios)
│   ├── uploads/           ← Archivos subidos por usuarios
│   ├── sgpm.db            ← Archivo de la base de datos (se crea solo)
│   ├── .env               ← Variables de entorno (NO subir a Git)
│   └── package.json
│
└── FrontAstro-main/       ← Interfaz web en Astro + React
    ├── src/
    │   ├── pages/         ← Páginas del sitio
    │   ├── components/    ← Componentes reutilizables
    │   ├── layouts/       ← Layouts base
    │   ├── lib/           ← Utilidades y conexión a la API
    │   └── styles/        ← Estilos globales
    └── package.json
```

---

## RESUMEN RÁPIDO — Comandos para arrancar todo

```bash
# Terminal 1 — Backend
cd Backend-main
pnpm install
pnpm dev

# Terminal 2 — Frontend (otra terminal)
cd FrontAstro-main
npm install
npm run dev
```

Luego abre http://localhost:4321 en el navegador.

---

## PROBLEMAS COMUNES

### ❌ Error: "Cannot find module" al iniciar el backend
**Solución:** Corre `pnpm install` dentro de `Backend-main/`

### ❌ La base de datos no se crea
**Solución:** Asegúrate de que el archivo `.env` existe en `Backend-main/` y que `NODE_ENV=development`

### ❌ El frontend no conecta con el backend
**Solución:** Verifica que el backend esté corriendo en el puerto `3000` antes de abrir el frontend

### ❌ Los correos no llegan
**Solución:** Verifica que `SMTP_USER` y `SMTP_PASS` en el `.env` sean correctos. Asegúrate de usar una **Contraseña de aplicación** de Google (no tu contraseña normal). Si estás en desarrollo, no es necesario que funcionen los correos.

### ❌ Error al crear el usuario Decano con el script
**Solución:** Asegúrate de haber corrido primero `seed-roles.ts` y de que exista al menos una facultad en la tabla `school`
