# Registro de Personas — Vercel + Supabase + GitHub

Misma app (tabla dinámica: buscar, filtrar, editar, crear, eliminar),
con arquitectura 100% en la nube y **dos vistas separadas**:

- **`/` — pública, sin login.** Cualquiera con el link puede ver y
  buscar los registros, pero no puede editarlos.
- **`/admin` — privada, con login.** Pide correo/contraseña (Supabase
  Auth). Solo ahí aparecen los botones de crear, editar y borrar.

Piezas:
- **GitHub** → guarda el código y dispara el despliegue automático.
- **Vercel** → aloja el frontend (`public/`) y el backend como funciones
  serverless (`api/`). Cada vez que hagas `git push`, se actualiza solo.
- **Supabase** → base de datos Postgres (tus 1000 registros) **y**
  Supabase Auth (maneja el login del admin).

## Estructura

```
registro-vercel/
├── api/
│   ├── registros/
│   │   ├── index.js     # GET (público) y POST (requiere login) para crear
│   │   └── [id].js      # GET (público), PUT/DELETE (requieren login)
│   ├── entidades.js     # lista de entidades para el filtro (público)
│   └── config.js        # entrega url/anonKey de Supabase al panel /admin
├── lib/
│   └── supabase.js      # conexión a Supabase + verificación de sesión
├── public/
│   ├── index.html        # vista pública (solo lectura)
│   ├── app.js
│   ├── style.css
│   └── admin/
│       ├── index.html    # login + CRUD completo
│       └── app.js
├── sql/
│   ├── schema.sql            # crea la tabla + políticas de seguridad
│   └── registros_import.csv  # tus 1000 registros, listos para importar
├── package.json
├── .gitignore
└── .env.example
```

## Cómo funciona la seguridad (en corto)

1. El panel `/admin` usa **Supabase Auth** para el login (correo +
   contraseña). Al iniciar sesión, el navegador recibe un token.
2. Cada vez que el admin crea, edita o borra un registro, el navegador
   manda ese token en el header `Authorization`.
3. Las funciones en `api/registros/*` revisan ese token antes de
   escribir. Sin token válido → error 401 (no autorizado).
4. Las lecturas (`GET`) nunca piden token — por eso la página pública
   funciona sin login.
5. Como capa extra, la base de datos también tiene reglas (RLS) que
   bloquean escritura a quien no esté autenticado, incluso si alguien
   intentara llamar a Supabase directamente sin pasar por tu API.

## Paso 1 — Crear el proyecto en Supabase

1. Ve a https://supabase.com → **New project**.
2. Elige nombre, contraseña de base de datos y región (elige una cercana,
   ej. `us-east-1`). Espera a que termine de aprovisionar (~2 min).
3. En el menú izquierdo entra a **SQL Editor → New query**, pega el
   contenido de `sql/schema.sql` y dale **Run**. Esto crea la tabla
   `registros`.
4. Entra a **Table Editor → registros → Insert → Import data from CSV**
   y sube el archivo `sql/registros_import.csv`. Deberías ver aparecer
   los 1000 registros en la tabla.
5. Ve a **Settings → API** y copia tres valores (los vas a necesitar en
   el paso 3):
   - **Project URL** (ej. `https://xxxxx.supabase.co`)
   - **service_role key** (⚠️ es secreta — nunca la pongas en el
     frontend ni la subas a GitHub; solo vive en Vercel como variable
     de entorno)
   - **anon public key** (esta sí es pública por diseño; se usa solo
     para el login del panel `/admin`)

6. Crea tu usuario administrador: **Authentication → Users → Add user**
   (elige "Create new user"). Pon tu correo y una contraseña. Con eso
   ya puedes entrar a `/admin` una vez desplegado.

7. Evita que cualquiera pueda registrarse solo: **Authentication →
   Providers → Email** y desactiva la opción "Allow new users to sign
   up". Así solo entran las cuentas que tú crees manualmente desde el
   dashboard.

## Paso 2 — Subir el código a GitHub

1. Crea un repositorio nuevo en https://github.com/new (puede ser
   privado).
2. Desde esta carpeta (`registro-vercel/`):
   ```bash
   git init
   git add .
   git commit -m "Registro de personas - Vercel + Supabase"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
   git push -u origin main
   ```
   (El `.gitignore` ya excluye `node_modules` y cualquier `.env`, así
   que tus claves nunca se suben.)

## Paso 3 — Desplegar en Vercel

1. Ve a https://vercel.com → **Add New → Project**.
2. Importa el repositorio de GitHub que acabas de crear.
3. Antes de darle "Deploy", abre **Environment Variables** y agrega:
   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | la Project URL que copiaste de Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | la service_role key que copiaste |
   | `SUPABASE_ANON_KEY` | la anon public key que copiaste |
4. Dale **Deploy**. En 1-2 minutos te da una URL pública, algo como
   `https://tu-app.vercel.app`:
   - `https://tu-app.vercel.app/` → vista pública, solo lectura.
   - `https://tu-app.vercel.app/admin/` → login con el correo y
     contraseña que creaste en el paso 6 de Supabase; ahí ya puedes
     crear, editar y borrar.

### Actualizaciones futuras
Cada vez que hagas cambios y corras:
```bash
git add .
git commit -m "cambios"
git push
```
Vercel vuelve a desplegar automáticamente, sin pasos manuales.

## Probar localmente antes de subir (opcional)

```bash
npm install -g vercel      # una sola vez
npm install
cp .env.example .env       # y llena tus claves de Supabase ahí
vercel dev
```
Abre `http://localhost:3000`.

## Notas importantes

- **Agregar más administradores:** repite el paso 6 (Authentication →
  Users → Add user) por cada persona que necesite acceso a `/admin`.
- **Quitar acceso a alguien:** bórralo desde **Authentication → Users**
  en Supabase; su sesión deja de funcionar de inmediato.
- **Recuperar contraseña:** de momento el login solo tiene
  correo/contraseña, sin flujo de "olvidé mi contraseña". Si lo
  necesitas, dime y lo agrego (Supabase lo soporta con "magic link" o
  correo de recuperación).
- **service_role key:** tiene permisos totales sobre la base de datos.
  Vive únicamente como variable de entorno en Vercel (nunca en el
  código ni en el navegador).
- **anon key:** es pública por diseño y queda visible en el navegador
  al usar `/admin` — está bien que así sea, Supabase la protege con las
  políticas RLS de `sql/schema.sql`.
- **Backups:** en Supabase, ve a **Database → Backups** para activar
  copias automáticas (en el plan gratuito hay backups diarios con
  pocos días de retención; si los datos son importantes, revisa los
  planes de retención más larga).
