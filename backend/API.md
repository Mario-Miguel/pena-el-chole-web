# Backend API contract

This is what the frontend expects from the backend. The frontend client lives in `src/api/client.js`; every request goes through it.

- Base path: `/api`. In development, Vite proxies `/api` to `http://localhost:8080` (`vite.config.js`), so there's no CORS setup needed locally. In production, either serve both from the same origin or set `VITE_API_URL` at frontend build time (then you need CORS).
- All bodies are JSON unless noted.
- Auth: every endpoint except those marked **public** expects `Authorization: Bearer <token>`.
- Errors: any non-2xx status. If the body is JSON with a `message` (or `error`) field, the frontend shows that text. A **401** on any endpoint (except login) logs the user out and redirects to `/Acceso`.

---

## 1. Auth

### `POST /api/auth/login`: **public**
```json
// request
{ "usuario": "pepe", "contrasena": "secreto" }
// 200 response
{
  "token": "<JWT or any opaque token>",
  "sesion": {
    "integranteId": "abc123",
    "nombre": "Pepe Pérez",
    "cargo": "tesorero",        // null | presidente | vicepresidente | tesorero | secretario | vocal | ...
    "avatarUrl": "/api/files/x.jpg",  // or null
    "esAdmin": false,
    "soloLectura": false,        // optional; the UI shows a read-only banner in Admin
    "googleEmail": "pepe@gmail.com"  // email of the linked Google account, or null (see "Google sign-in")
  }
}
```
- Look up the `SesionUsuario` whose `usuario` matches (case-insensitive). Reject it if `disabled`, and check the password against the stored **hash**.
- `nombre` and `cargo` come from the `Integrante` with `id = sesionUsuario.integrante_id`.
- The special username `__admin__` logs in as admin (`integranteId: "__admin__"`, `nombre: "Admin"`, `esAdmin: true`). Its password should come from backend config/env, not code.
- Wrong credentials: 401 with `{ "message": "Usuario o contraseña incorrectos" }` (shown as-is).

### `GET /api/auth/me`
Returns the same `sesion` object for the current token. It's called after the avatar changes.

### `GET /api/auth/usuarios`: **public**
This feeds the quick user picker on the login page. Return only **active** accounts (a `SesionUsuario` exists and isn't `disabled`) whose `Integrante.categoria != "patitas"`:
```json
[ { "id": "<integranteId>", "nombre": "Pepe Pérez", "usuarioLogin": "pepe" } ]
```
`usuarioLogin` is `SesionUsuario.usuario`, falling back to `Integrante.nombre`.

Logout is client-side only (the token is discarded).

### Google sign-in

Members can sign in with their Google account instead of user/password. The frontend uses Google Identity Services: the Google button gives it an **ID token** (a JWT signed by Google, called `credential`), which it sends as-is. The backend must **verify** it on every call that receives one (signature with Google's public keys, `iss` = `accounts.google.com` or `https://accounts.google.com`, `aud` = our client ID, not expired, `email_verified = true`). With the Java Google API client this is `GoogleIdTokenVerifier` with `setAudience(List.of(clientId))`. An invalid token is **401** `{ "message": "No se pudo verificar la cuenta de Google" }`.

- Identify the Google account by the token's `sub` (stable), not by `email` (it can change). Store both on the account (`SesionUsuario`): `google_sub` (unique, never returned) and `google_email` (for display; refresh it on each Google login).
- A Google account can be linked to **one** member, and a member has **one** Google account.
- The client ID is backend config (e.g. env `GOOGLE_OAUTH_CLIENT_ID`; an OAuth 2.0 "Web application" client in Google Cloud whose *Authorized JavaScript origins* include the app's URL and `http://localhost:5173`). No client secret is needed. If it isn't set, the feature is off.
- `__admin__` can't link a Google account (**400**).

#### `GET /api/auth/google/config`: **public**
`{ "clientId": "1234-abc.apps.googleusercontent.com" }`, or `{ "clientId": null }` when Google sign-in is off (the frontend then hides every Google button).

#### `POST /api/auth/google`: **public**
```json
// request
{ "credential": "<Google ID token>" }
```
- Linked to an account (`google_sub` matches): same response as `/auth/login` (`{ token, sesion }`). A `disabled` account is **403** `{ "message": "Tu cuenta está desactivada" }`.
- Not linked: **200** with
```json
{
  "vinculada": false,
  "email": "pepe@gmail.com",
  "nombre": "Pepe Pérez",          // name in the Google account, may be null
  "solicitud": null,                // or this Google account's latest request (see below)
  "miembros": [ { "id": "<integranteId>", "nombre": "Pepe Pérez" } ]
}
```
`miembros` is the list the user picks from: members with `categoria != "patitas"` whose account has no Google account linked (members without an account are included). It's only returned after a valid Google token, so member names aren't fully public.

#### `POST /api/auth/google/solicitudes`: **public**
Someone who signed in with an unlinked Google account asks to be a member; an admin has to approve it.
```json
// request
{ "credential": "<Google ID token>", "integranteId": "<id>" }
// 201 response: the request
{
  "id": "…", "integranteId": "<id>", "integranteNombre": "Pepe Pérez",
  "email": "pepe@gmail.com", "nombreGoogle": "Pepe Pérez",
  "estado": "pendiente", "created_date": "2026-12-08T10:00:00Z"
}
```
- `estado` is `pendiente` or `rechazada` (approving links the account and deletes the request, so there is no `aprobada`).
- One request per Google account: a new one **replaces** the previous one (pending or rejected).
- **409** if the Google account is already linked, or the member already has a Google account (`"Ese miembro ya tiene una cuenta de Google vinculada"`). Unknown `integranteId` or a `patitas` member: **400**.
- Store it in a table of its own (e.g. `google_link_request`: `id`, `member_id` FK, `google_sub`, `email`, `google_name`, `status`, `created_date`). Broadcast SSE events with `entity: "SolicitudGoogle"` when a request is created, approved or rejected, so the admin panel refreshes.

#### `GET /api/auth/google/solicitudes`: admins
Pending requests (same shape as above), oldest first. Admins are `esAdmin`, `presidente` and `vicepresidente`, as for writing `SesionUsuario`; anyone else is **403**.

#### `POST /api/auth/google/solicitudes/{id}/aprobar`: admins
Links the request's `google_sub`/`email` to the member's account and deletes the request. If the member has no `SesionUsuario`, create one with `usuario` = the Google email and **no password** (password login always fails for it until an admin sets one). **409** if, since the request was made, the member got a Google account or this Google account got linked elsewhere. 204.

#### `POST /api/auth/google/solicitudes/{id}/rechazar`: admins
Sets `estado` to `rechazada` (the user sees it the next time they try Google sign-in). 204.

#### `POST /api/auth/google/vinculo`
A signed-in member links their own Google account, with no approval (they already proved who they are with their password).
```json
{ "credential": "<Google ID token>" }
```
Returns the updated `sesion` (with `googleEmail`). **409** `"Esa cuenta de Google ya está vinculada a otro miembro"` if `google_sub` is taken. Delete any pending request from that Google account.

#### `DELETE /api/auth/google/vinculo`
Unlinks the current user's Google account. Returns the updated `sesion` (`googleEmail: null`).

#### `DELETE /api/auth/google/vinculo/{integranteId}`: admins
Unlinks a member's Google account (from Admin → Miembros → Accesos). 204; 404 if the member has none.

### User preferences

The UI preferences that follow a member across devices (home widgets, bottom bar, app drawer, menu order, header toggles…). The frontend keeps them in `localStorage` as a cache and syncs them here (`src/app/preferences/`). The backend doesn't interpret `data`: it's one JSON document per member whose keys are the frontend's `localStorage` keys. `__admin__` has no preferences on the server (its stay in the browser).

#### `GET /api/auth/preferencias`
```json
{ "integranteId": "<id>", "data": { "pena_bottom_nav": ["Inicio", "Chat"], "pena_show_search": true }, "updatedDate": "2026-12-10T10:00:00Z" }
```
**404** if the member has saved nothing yet (the frontend then uploads what the browser has).

#### `PUT /api/auth/preferencias`
The body is the whole `data` object; it **replaces** the stored one. Returns the same shape as `GET`.

---

## 2. Entities (generic CRUD)

Every entity uses the same URL pattern: `/api/entities/{Entity}`, where `{Entity}` is the PascalCase name used in the frontend (`Integrante`, `ChatMensaje`, …; full list below).

### Record shape
A record is a flat JSON object with the entity's own fields plus these system fields, which the backend sets:

| field | notes |
|---|---|
| `id` | string; generated by the backend |
| `created_date` | ISO-8601 timestamp; the frontend sorts on it a lot |
| `updated_date` | ISO-8601 timestamp |
| `created_by_id` | id of the user who created it (`sesion.integranteId`) |

Field names are snake_case (`integrante_id`, `fecha_entrega`, …). Clients may send arbitrary fields. The real field lists per entity aren't in this repo, so look at what each frontend component reads and writes.

### Endpoints

| Method & path | Frontend call | Description |
|---|---|---|
| `GET /api/entities/{E}` | `list(sort, limit, skip)` / `filter(query, sort, limit, skip)` | Returns a JSON **array**. |
| `GET /api/entities/{E}/{id}` | `get(id)` | Returns one record, or 404. |
| `POST /api/entities/{E}` | `create(data)` | Returns the created record (with `id` etc.). |
| `POST /api/entities/{E}/bulk` | `bulkCreate(items)` | Body is an array. Returns the created records **in the same order**. |
| `PATCH /api/entities/{E}/{id}` | `update(id, data)` | **Partial** update: merge the given fields and keep the rest. Returns the updated record. |
| `DELETE /api/entities/{E}/{id}` | `delete(id)` | 204 (or 200). |
| `POST /api/entities/{E}/delete-many` | `deleteMany(ids)` | Body `{ "ids": ["..."] }`. 204. Used by backup restore. |
| `GET /api/entities/{E}/schema` | `schema()` | Optional. Returns a JSON Schema-like description of the fields. It's only used by the admin "Código" panel, which tolerates failures. |

### Query parameters for `GET /api/entities/{E}`
- `sort`: a field name, optionally prefixed with `-` for descending. Examples: `-created_date` (by far the most common), `-fecha`, `-anio`, `nombre`, `clave`. Sort numbers numerically and strings alphabetically.
- `limit`, `skip`: optional integers. With no `limit`, return everything. Backup export pages through with `limit=500&skip=…` and stops when it gets fewer than `limit`.
- **Every other parameter is an equality filter** on that field, ANDed together. Values arrive as strings, so compare them against the field's type: `completada=false` should match the boolean `false`, and `anio=2026` the number 2026. Filtering on `id` must work too. Examples in the code: `?clave=app_nombre`, `?integrante_id=abc`, `?grupo_id=x&sort=created_date`, `?integrante_id=abc&tipo=pago`.
  `sort`, `limit` and `skip` are reserved names, so no entity field can be filtered with them.

### Special rules for `SesionUsuario` (login accounts)
Fields: `integrante_id`, `usuario`, `contrasena`, `disabled`, `avatar_url`, `google_email`.
- `google_email` is **read-only**: the email of the linked Google account, or `null`. It's set and cleared only through the `/api/auth/google/...` endpoints; sent in a `POST`/`PATCH` it's ignored. `google_sub` is never returned.
- `contrasena` is **write-only**. On create and update, hash it (e.g. BCrypt) and **never** return it in any response.
- Who may write: admins (`esAdmin`, `presidente`, `vicepresidente`) can create, update and delete any account. A regular user may only update **their own** account (`integrante_id` = their `integranteId`), and only the `contrasena` and `avatar_url` fields (the profile page changes the password and avatar this way).
- Anything else returns **403** with `{ "message": ... }` (e.g. `"Solo puedes modificar tu propia cuenta"`, `"Solo puedes cambiar tu contraseña y tu avatar"`). The permission check runs before validation, so a user without permission gets 403 rather than a 400 like `"Ese usuario ya existe"`. Reading accounts (`list`/`filter`/`get`) is open to any authenticated user.

### Special rules for beer (`ConsumoCerveza`, `CervezaPago`)
There is no per-person beer counter. A person's beers are the sum of `cantidad` of their `ConsumoCerveza` rows with `archivado=false`, and what they have paid is the sum of `importe` of their `CervezaPago` rows with `archivado=false` (`src/lib/cerveza.js` does the maths).
- Both are linked to a member by `integrante_id` (foreign key to `Integrante`). `integrante_id: null` means the guests ("Invitados").
- `ConsumoCerveza`: `cantidad` (integer > 0, required), `integrante_id`, `tipo` (may be null), `archivado`, `anio_archivo`. Any authenticated user may create, update and delete.
- `CervezaPago`: `importe` (required, not 0, **may be negative**: discounts and manual corrections are stored as negative payments), `integrante_id`, `fecha` (ISO instant), `notas`, `archivado`, `anio_archivo`. Reading is open to any authenticated user; writing (create, update, delete) only to admins (`esAdmin`, `presidente`, `vicepresidente`), otherwise **403**.
- Closing the year does not delete anything: the frontend PATCHes every open consumption and payment with `{ archivado: true, anio_archivo }`.
- An unknown `integrante_id` returns **409**, and so does deleting an `Integrante` that still has beer consumptions or payments.

### Special rules for `Cuota`, `TicketFactura` and `EnlaceUtil`
- **Days** (`Cuota.fecha_pago`, `TicketFactura.fecha`, `TicketFactura.fecha_pago`) are returned as `"2026-03-01"`. On input they also accept a date with time (only the day is kept), and `""` means `null`.
- `Cuota`: `integrante_id`, `integrante_nombre`, `concepto` and `importe` (≥ 0) are required. `mes` (`"2026-05"`, optional) marks a monthly fee; a member can't have two cuotas for the same `mes` (**409**). Reading is open to any authenticated user. Admins (`esAdmin`, `presidente`, `vicepresidente`) and `tesorero` can do everything. Any other member can only:
  - `POST` a paid month for **themselves** (`integrante_id` = their own id, with `mes`). The backend ignores `importe` and `concepto` and uses the monthly fee in `AppConfig` `cuota_importe` (**400** if it is not set) and `"Cuota Mayo 2026"`.
  - `DELETE` a month they marked themselves. Anything else is **403**.
- An `Integrante` with cuotas cannot be deleted (**409**).
- `TicketFactura`: only `importe` (≥ 0) is required. `items` (list of line objects) and `fotos` (list of URLs) are always returned as arrays. `integrante_id: ""` is stored as `null`, and deleting the `Integrante` sets it to `null` while keeping `integrante_nombre`. Any authenticated user may create, update and delete; `bulk` and `delete-many` are admin only.
- `EnlaceUtil`: `titulo` and `url` are required. Writing is limited to admins, `secretario`, `tesorero` and `vocal` (like `puedeGestionar` in `Enlaces.jsx`).
- `MovimientoCaja`: `cantidad` is signed: positive = income, negative = expense. `tipo` (`ingreso`/`gasto`) always matches the sign. If `tipo` is sent, it wins and the sign of `cantidad` is adjusted (`{tipo: "gasto", cantidad: 30}` is stored as `-30`); if not, it comes from the sign. `cantidad` can't be missing or `0`, `concepto` and `fecha` are required, `categoria` defaults to `otros`, and any other `tipo` is **400**. In a `PATCH`, `cantidad` alone sets `tipo` from its sign and `tipo` flips the sign. Reading is open to any authenticated user; writing is limited to admins and `tesorero` (like `puedeEditar` in `LibroCajaContent.jsx`). `bulk` and `delete-many` are admin only.
- `PagoRegistrado`: `persona` is the payer's **name** (required). It's how the frontend matches payments with `ItemCompra.comprador_nombre`, and it may be someone outside the club. `integrante_id` links it to a member: it's optional on input (an unknown id is **409**), and if missing it's filled with the member whose `nombre` matches `persona` (case-insensitive, only when exactly one matches); otherwise it stays `null`. `registrado_por` / `registrado_por_id` are taken from the token, not from the body (`"Admin"` and `null` for `__admin__`). Deleting a member sets both ids to `null` and keeps the names. `importe` must be > 0; it's the only field a `PATCH` may change (the others are **400**). Reading is open to any authenticated user; writing is limited to admins and `tesorero` (like `puedePagar`). `bulk` and `delete-many` are admin only.
- `Proveedor`: the supplier catalog. `nombre` is required and unique, ignoring case and surrounding spaces (**409** "Ya existe un proveedor con ese nombre"). `categoria` is one of `supermercado`, `ferreteria`, `bodega`, `material_obra`, `imprenta`, `hosteleria`, `servicio`, `otro` (default `otro`; anything else is **400**). Any authenticated user can create or update suppliers, like `TicketFactura`. Deleting, `bulk` and `delete-many` are admin only, and a supplier with debts can't be deleted (**409**).
- `DeudaProveedor`: a debt only references its supplier by `proveedor_id`, which must be an existing `Proveedor` (missing is **400**, unknown is **409**). There is no free-text `proveedor` field: the frontend gets the name from the `Proveedor` list. `importe` must be > 0, `pagado` defaults to `false`, `fecha_vencimiento` is an optional day (`""` = `null`), `fecha_pago` is the optional day it was paid (same format; the frontend sets it to today when marking it paid and to `null` when unmarking it, as with `TicketFactura`; the backend doesn't derive it from `pagado`), and `concepto`/`notas` are optional. There is no `fecha` field: sort by `created_date`. Any authenticated user can manage debts; `bulk` and `delete-many` are admin only.
- `Presupuesto`: one per year. `anio` is required, between 2000 and 2100, and unique (**409** "Ya hay un presupuesto para ese año"). `partidas` and `ingresos` are lists of objects stored as sent (`jsonb`): `null` is an empty list, `null` elements are dropped, and an element that isn't an object is **400**. The two screens use different shapes for `partidas`: Finanzas `{concepto, categoria, importe_estimado, importe_real}` and Panel de cargos `{concepto, importe, apartado}`. A `PATCH` replaces each list that it sends. Reading is open to any authenticated user; writing is for admins (presidente, vicepresidente) and the `tesorero` (`CARGOS_FINANZAS` in the frontend); others get **403**.

### Special rules for lotteries (`Loteria`)
- `nombre` is required. `estado` is `activa` or `cerrada` (anything else is **400**) and defaults to `activa`.
- `precio_carroza`, `precio_participacion` and `total_papeletas` are numbers ≥ 0 (`null` is **400**). When missing on create they default to `0`, `1` and `0`.
- `numero_que_se_juega` is a **string** (keeps leading zeros). `fecha_limite` is a day (`"2026-12-20"`; a date-time is cut to the day). `""` in `fecha_limite`, `numero_que_se_juega` or `imagen_papeleta_url` is stored as `null`.
- Reading is open to any authenticated user. Creating, updating and deleting is limited to admins, `secretario`, `tesorero` and `vocal` (like `CARGOS_EDIT` in `Loteria.jsx`). `bulk` and `delete-many` are admin only. Deleting a lottery also deletes its `TalonarioLoteria` books (`Loteria.jsx` deletes them first anyway); its `EntregaTalonario` entries are kept with `loteria_id` set to `null` and keep `loteria_nombre`.

### Special rules for lottery books (`TalonarioLoteria`, `EntregaTalonario`)
- `numeros_inicio` and `numeros_fin` are stored and returned as **strings** (to keep leading zeros). On input they also accept JSON numbers (`701` → `"701"`).
- `loteria_id` must be an existing `Loteria` (**409** otherwise). `integrante_id` must exist (**409** otherwise). Deleting the `Integrante` sets `integrante_id` to `null` in both entities and keeps `integrante_nombre`.
- `TalonarioLoteria`: `loteria_id` and `integrante_id` (unless `externo`) are required and can't be changed later (**400**). `cantidad_asignada`, `cantidad_vendida` and `cantidad_devuelta` are integers ≥ 0 and default to `0`; `entregado` and `devuelto` default to `false`. Reading is open to any authenticated user. Creating, updating and deleting is limited to admins, `secretario`, `tesorero` and `vocal` (like `CARGOS_EDIT` in `Loteria.jsx`). Any other member may only `PATCH { cantidad_vendida }` on **their own** books (`integrante_id` = their id); anything else is **403**. `bulk` and `delete-many` are admin only.
- External holders (shops, people outside the club): a `TalonarioLoteria` with `externo: true` has no `integrante_id` (sending one is **400**) and `integrante_nombre` holds the holder's name (required, can't be emptied later: **400**). `contacto` is optional free text (phone, address…); `""` is stored as `null`. `externo` defaults to `false` and can't be changed later (**400**). Only the managing roles can update external books. For a non-external book, `integrante_id` is still required (**400**).
- `EntregaTalonario` is a history log: a copy of the book when it was delivered (`loteria_id`, `loteria_nombre`, `talonario_id`, `integrante_id`, `integrante_nombre`, `numeros_*`, `cantidad_*`, `fecha_entrega`, `notas`). `fecha_entrega` is an ISO instant and defaults to now. Deleting the book sets `talonario_id` to `null` and keeps the entry (an unknown `talonario_id` is **409**). Reading is open to any authenticated user; creating is limited to the same roles as `TalonarioLoteria`. `PATCH` only changes `notas` (any other field that changes is **400**); `PATCH`, `DELETE`, `bulk` and `delete-many` are admin only.

### Entities used by the frontend (57)
```
ActaReunion Actividad AdminLog AppConfig Carpeta CervezaPago ChatGrupo ChatMensaje
CompraArchivo ConcursoSeccion ConsumoCerveza CuentaAtras Cuota DeudaProveedor
DiaCalendario Documento EnlaceUtil EntregaTalonario FeedbackApp GrupoTrabajo
IAConversacion IARegistro Integrante ItemAlmacen ItemCompra Logro LoteCerveza Loteria
Mascota MediaItem MovimientoAlmacen MovimientoCaja NotaPersonal Notificacion ObraAnio
ObraDocumento PagoRegistrado Papelera PermisoSeccion PlazoCalendario PrestamoAlmacen
Presupuesto Proveedor ResultadoAnio SesionUsuario Sugerencia SugerenciaActividad
TalonarioLoteria Tarea TareaReunion TicketFactura Vehiculo VehiculoPieza VehiculoRevision
VehiculoTarea Votacion VotoRespuesta
```
`AppConfig` is a key/value store (`clave`, `valor`, where `valor` is often a JSON string). It holds app settings: colours, name, menu labels, disabled pages and so on.

**Implementation tip:** you don't need 58 hand-written controllers to get the app running. A common approach is one generic controller for `/api/entities/{entity}`, backed by a table that stores each record as JSON (PostgreSQL `jsonb`). Then give the important entities (`SesionUsuario`, `Integrante`, the finance ones) their own JPA entity and controller. Spring picks the more specific mapping (`/api/entities/SesionUsuario`) over `/api/entities/{entity}`.

**Entities not implemented yet:** the frontend copes with entities that have no endpoint. If `GET /api/entities/{E}` returns **404**, `client.js` marks `E` as "not implemented" until the page is reloaded:
- `list`/`filter` on `E` return `[]`.
- Writes to `E` throw `NoImplementadoError`.
- The sections that depend on `E` show a "🚧 En construcción" notice (`components/shared/EnConstruccion.jsx`).

So a list endpoint must never answer 404 once it exists: return `[]` instead. The 404 has to come with a valid token; without one the backend answers 401 and the frontend logs the user out.

---

## 3. Real-time updates

### `GET /api/events?token=<token>`
This is a Server-Sent Events stream (`text/event-stream`). Browsers' `EventSource` can't send headers, so the token comes as a query parameter. The frontend opens **one** stream and keeps it open while something is subscribed.

Send each change to an entity as a default (unnamed) SSE message whose `data` is:
```json
{ "entity": "ChatMensaje", "type": "create", "id": "<record id>", "data": { ...full record... } }
```
`type` is `create`, `update` or `delete` (for `delete`, `data` may be just `{ "id": ... }`).

The frontend currently listens to: `ChatMensaje` (live chat), `SolicitudGoogle` (Google link requests, admin panel; not a CRUD entity, see "Google sign-in"), `Tarea`, `Votacion`, `ActaReunion` and `Actividad` (browser notifications on `create`). Broadcasting every entity is fine.

---

## 4. Files

### `POST /api/files`
Multipart form with one field, `file`. Returns:
```json
{ "file_url": "/api/files/3f2a…-foto.jpg" }
```
The URL is stored in records and used directly in `<img src>`, `<a href>` and `<video>`, so **`GET` on that URL must be public** (browsers don't send the bearer token for images). Use unguessable names (e.g. a UUID). Uploads include photos, PDFs and other documents.

---

## 5. AI (optional)

### `POST /api/ai/llm`
```json
// request
{ "prompt": "…", "response_json_schema": { "type": "object", "properties": { "emoji": { "type": "string" } } } }
// response
{ "result": "plain text answer" }          // when no schema was sent
{ "result": { "emoji": "📦" } }             // when response_json_schema was sent
```
This powers the "Cholín" chat assistant (`Chat.jsx`), the admin AI helper (`IACreador.jsx`) and emoji suggestions for warehouse categories.

### `POST /api/ai/image`
```json
// request
{ "prompt": "Simple flat icon for…" }
// response
{ "url": "/api/files/icon-….png" }
```
This generates warehouse category icons. Until it's implemented, those buttons simply fail.

---

## 6. Reports

### `GET /api/informes/contabilidad?desde=2026-01-01&hasta=2026-12-31`

Downloads the accounting report as an Excel file (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="contabilidad-<desde>-a-<hasta>.xlsx"`). Both dates are optional days (`AAAA-MM-DD`, both included); without them it's the current year, and with only `desde` it runs to the end of that year. `desde` after `hasta` is **400**. Allowed for admins and any cargo (`secretario`, `tesorero`, `vocal`), like the Contabilidad page; others get **403**. Client: `api.informes.contabilidad({ desde, hasta })` → `{ blob, nombre }`.

It's built from `backend/src/main/resources/report/plantilla-contabilidad.xlsx` (Excel tables with their styles and formulas) and follows the same rules as Contabilidad (`consolidarContabilidad` in `src/features/finanzas/logica.ts`):
- **Resumen**: `Balance` table = Movimientos balance + lottery profit + paid fees, plus "A deber" (unpaid tickets) and pending supplier debts.
- **Movimientos**: cash book, tickets, beer payments, beer batches, recorded payments and paid supplier debts (dated by `fecha_pago`).
- **Gastos** (tickets), **Cuotas** (one row per member, a column per month), **Cerveza** (accounts and batches) and **Lotería** (every book, sold or not, and totals per campaign; a campaign belongs to the period it was created in, like the lottery profit in Contabilidad, not to its `fecha_limite`).

### `POST /api/informes/contabilidad/google-sheets`

Writes the current year's accounting report to the Google Sheets spreadsheet right away (no body) and returns `{ "url": "https://docs.google.com/spreadsheets/d/<id>/edit" }`. Same permissions as the Excel download (admins and any cargo; others get **403**). **503** if the sync is disabled (`app.google-sheets.enabled=false`); **502** if Google rejects it or the Google template doesn't match the report (the `message` says why). The same sync also runs on its own every night and about 2 minutes after any change to fees, tickets, beer, lottery, cash book, payments, supplier debts, members or app settings; see `GUIA_EXPORTAR_FINANZAS.md`. Client: `api.informes.sincronizarGoogleSheets()` → `{ url }` (the "Google Sheets" button in Contabilidad).

