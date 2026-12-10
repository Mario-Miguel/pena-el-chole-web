# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Management web app (PWA) for "Peña El Chole", a club/association. The repo has two parts: `frontend/` and `backend/`. **Frontend paths in this file (`src/...`, `public/...`, `docs/...`, `vite.config.js`…) are relative to `frontend/`.** The frontend is React 18 + Vite 6 + Tailwind 3 + shadcn/ui. It was originally built on the Base44 platform and has been moved off it: it now talks to a custom REST backend (Spring Boot, in `backend/`) that the user is writing themselves **as a learning project**. Don't implement backend code unless explicitly asked. In the frontend, **names are in English** (folders, files, components, hooks, types, exported functions/constants, shared-component props, CSS classes and colour tokens), while **UI text, comments and local variables are in Spanish**. Anything from the backend contract stays Spanish (entity names like `"Integrante"`, fields like `nombre`, `AppConfig` keys), and so do routes and page keys (`/Finanzas`, `createPageUrl("Finanzas")`, `ALL_PAGES` keys): the route `/Finanzas` is implemented by `src/pages/Finance.tsx`. In the backend, code (classes, fields, methods, tests), tables and columns are in **English** (e.g. `Member` → table `member`), while the API contract (`/api/entities/Integrante`, JSON keys like `nombre`) stays in Spanish, mapped with `@JsonProperty` in DTOs and `@ApiName` on entity fields.

## Commands

The package manager is **pnpm** (`pnpm-workspace.yaml` allows esbuild's build script).

```bash
cd frontend
pnpm install
pnpm run dev        # vite dev server; proxies /api -> http://localhost:8080
pnpm run build      # production build -> dist/ (also the main correctness check)
pnpm run preview
```

Docker: `frontend/Dockerfile` (Vite build served by nginx, which also proxies `/api` and the SSE stream to `BACKEND_URL`; config in `frontend/nginx.conf.template`) and `backend/Dockerfile` (Maven build, JRE runtime, tests skipped). The root `compose.yaml` runs both with Postgres using the ghcr.io images (no `build:`, so it can be published with `docker compose publish`; build locally with `docker compose -f compose.yaml -f compose.build.yaml up -d --build`, needs `JWT_SECRET`); `backend/compose.yaml` is only the dev database. `.github/workflows/docker.yml` builds both images and pushes them to `ghcr.io/mario-miguel/pena-{frontend,backend}` (`latest` on main, semver on `v*` tags); compose uses those image names, so `docker compose pull` gets them; it also publishes `compose.yaml` itself as the OCI artifact `ghcr.io/mario-miguel/pena-el-chole`, run with `docker compose -f oci://…`. With `oci://`, relative paths resolve inside compose's cache, so file paths in `compose.yaml` must be absolute (hence `${PWD}`). Secrets never go into the images: at runtime compose reads a `.env` (template `.env.example`) and mounts the Google service-account JSON as the compose secret `/run/secrets/google_credentials` (host path `GOOGLE_CREDENTIALS_PATH`).

Backend (Spring Boot 4.1, Java 21, Maven wrapper), see `backend/README.md`: `cd backend && docker compose up -d && ./mvnw spring-boot:run`; tests with `./mvnw test` (single test: `./mvnw test -Dtest=IntegranteControllerTest`), which need Docker for Testcontainers. Code is organized by feature package (`integrante/` = entity, repository, service, controller, DTO); the schema is managed by Flyway migrations with `ddl-auto=validate`.

There is no frontend test suite. `pnpm run typecheck` runs `tsc --noEmit` (strict, `allowJs`); eslint is not installed, so `lint` doesn't work.

## Frontend ⇄ backend contract

- All backend access goes through `src/api/client.js` (`import { api } from "@/api/client"`). It mimics the old Base44 SDK shape so call sites stayed the same:
  - `api.entities.<Entity>.list/filter/get/create/bulkCreate/update/delete/deleteMany/schema/subscribe`
  - `api.auth.login/me/logout/usuariosAcceso`, and `api.auth.google.*` (Google sign-in and linking a Google account to a member; UI in `src/features/auth/`)
  - `api.uploadFile`, `api.invokeLLM`, `api.generateImage`
- `api.entities` is a Proxy, so dynamic names (`api.entities[key]`) work.
- **`backend/API.md` is the source of truth for endpoints.** If you change or add a call in `client.js`, update `API.md` in the same change.
- The JWT is stored in `localStorage["pena_token"]`. A 401 clears it and redirects to `/Acceso`. Real-time updates use a single SSE stream (`/api/events?token=`).
- `SesionUsuario.contrasena` is write-only: the backend hashes it and never returns it. Don't add UI that reads passwords.

## Frontend migration (in progress)

The frontend is being migrated, feature by feature, to TypeScript with a shared theme and mobile-first layouts. **`docs/frontend-architecture.md` is the reference: follow it for all new or touched frontend code.** In short:
- New code lives in `src/features/<feature>/` (`types.ts`, `api.ts`, `logic.ts`, `components/`, `<Name>Page.tsx`); `src/pages/<Name>.tsx` only re-exports the page. Old paths of moved components keep one-line re-export shims.
- Data: `defineEntity<T>("Entidad")` from `src/api/entities.ts` (React Query hooks, SSE invalidation built in) instead of `useEffect` + `api.entities`.
- Layout and UI: `@/shared/ui` (`Page`, `Section`, `StatGrid`, `ResponsiveDialog`, `ResponsiveTable`…), shadcn primitives in `src/components/ui` (TS), helpers in `@/shared/lib` (`format`, `permissions`, `toasts`).
- Styles: **`docs/style-guide.md` is the style guide** (live version at `/GuiaEstilo`). Look (colour, type, borders, radii, shadows) comes from the semantic classes in `src/styles/*.css` (`.btn .btn-primary`, `.card`, `.hint`, `.label`, `.control`, `.link`, `.action`, `.badge .tone-*`, `.chip`…, defined with `@apply` in `@layer components`) or from `@/shared/ui`; Tailwind utilities in components are for placement only (flex, gap, margins, widths, breakpoints). `<Button>` maps its variants to the same `.btn-*` classes. Colours only via tokens (`bg-card`, `text-muted-foreground`, `bg-primary`, `text-brand`, `success`/`warning`/`info`/`destructive`…); no hex colours, `gray-*` or `dark:`. Tokens are in `src/styles/tokens.css`; `appConfig.js` writes `--brand-h/s/l` and `--gold-h/s/l` from the configured colours. `src/index.css` only imports the files in `src/styles/`; `legacy-dark.css` holds the legacy dark-mode patches (don't add to it). Minimum touch target 36 px; use `<Selector>`, never a native `<select>`.

The sections below describe the legacy code, which is still most of the app.

## Architecture

**Routing:** `src/App.jsx` defines all routes by hand (`/<PageName>`, matching the files in `src/pages/`). Most pages are `React.lazy` loaded; `Home` (`/Inicio`) and `Login` (`/Acceso`) load eagerly. Many legacy pages are now `<Navigate>` redirects to consolidated pages (e.g. Cuotas/LibroCaja/Presupuesto → Finanzas; ToDo/GruposTrabajo/TareasReunion → Organizacion; Concurso/Resultados/Trofeos/Obra → Desfile). `src/pages.config.js` is a leftover Base44 file and isn't imported. To add a page, add a route in `App.jsx`, an entry in `src/lib/pagePrefetch.js` (`pageImports`) and, if it belongs in navigation, an entry in `ALL_PAGES` in `src/lib/menuConfig.js`. Build links with `createPageUrl(name)` from `@/utils`.

**Auth/session (migrated, TS):** `src/app/auth/AuthContext.tsx` is provided inside `Layout.tsx`. `login()` and `loginWithGoogle()` call the backend; the login page and the Google sign-in pieces live in `src/features/auth/`. The session `{ integranteId, nombre, cargo, avatarUrl, esAdmin, soloLectura? }` is cached in `localStorage["pena_sesion"]`, and `refreshSesion()` re-reads it from `/api/auth/me`. Permissions come from `cargo` (presidente, vicepresidente, tesorero, secretario, vocal…) and `esAdmin` (e.g. `puedeConfigurar`). `Layout.jsx` redirects users without a session to `/Acceso`. The special admin username is `ADMIN_ID = "__admin__"`; the backend checks its password.

**Layout (migrated, TS):** `src/app/layout/Layout.tsx` (re-exported by `src/Layout.jsx`) wraps every page: `AppHeader`, `AppSidebar` (desktop), `HamburgerMenu`/`BottomBar` (mobile), `AppDrawer`, `GlobalSearch`, chat/notes bubbles, and browser notifications (`browserNotifications.ts`). Navigation data is in `navigation.ts`. `components/layout/{HelpIcon,PageTransition,BottomNavConfig,AppDrawer}` are shims.

**Data access:** components call `api.entities.*` directly, mostly inside `useEffect`; React Query is configured in `App.jsx` but rarely used. Audit logging goes through `logAction()` (`src/lib/auditLog.js`), member notifications through `src/lib/notifications.js`, and money calculations through `src/lib/finance.js`. Entity field schemas are not in the repo; work them out from the components that read and write them.

**Runtime-configurable app settings:** stored as key/value rows (`clave`/`valor`) in the `AppConfig` entity, cached in `localStorage`, and broadcast with `window` CustomEvents that components listen for:
- `src/lib/appConfig.js`: primary/secondary colour (CSS vars `--app-primary`, `--app-secondary`), app name, custom menu labels. Events: `appNombreChanged`, `appLabelsChanged`. Edited in `components/admin/AppSettings.jsx`.
- `src/lib/menuConfig.js`: `ALL_PAGES` is the central page registry (labels, emoji, help text for Ayuda). It also stores disabled pages (`AppConfig` key `menu_desactivado`; `UNDISABLEABLE` pages can't be disabled) and the menu order.
- `src/lib/uiPrefs.js`: per-device UI toggles, event `uiPrefChanged`.

**Styling:** Tailwind with shadcn/ui components in `src/components/ui/` (react-day-picker v8, recharts v2, tailwind-merge v2: keep these major versions). Legacy code has been mechanically moved to theme tokens (`bg-primary`, `text-brand`, `text-muted-foreground`…) and the common style classes, but still carries loose utilities. Dark mode uses the `.dark` class; the remaining legacy overrides live in `src/styles/legacy-dark.css`. The `@/` alias is defined in `vite.config.js`. The PWA files are `public/manifest.json`, `public/sw.js` and `public/logo.jpg`.

**Base44 leftovers:** the admin "Código" panel (`components/admin/AppCode.jsx`) and `src/lib/webSourceFiles.js` come from Base44's "download code" feature. They embed stale copies of old config files and still reference the `*.base44.app` URL. Don't treat them as a source of truth. `appConfig_db.json` is an old dump of `AppConfig`.
