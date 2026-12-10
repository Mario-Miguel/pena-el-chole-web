/**
 * Cliente HTTP del backend propio (Spring Boot).
 * El contrato de los endpoints está documentado en backend/API.md.
 *
 * En desarrollo Vite redirige /api a http://localhost:8080 (ver vite.config.js).
 * En producción se puede apuntar a otro host con VITE_API_URL.
 */

import {
  configureProbe, isNotImplemented, markImplemented, markNotImplemented,
} from "@/lib/backendAvailability";

const API_URL =`${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api`;

const TOKEN_KEY = "pena_token";
const SESION_KEY = "pena_sesion";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : "";
}

// Rutas de acceso cuyo 401 es "credenciales incorrectas", no "sesión caducada"
const RUTAS_PUBLICAS_AUTH = new Set(["/auth/login", "/auth/google", "/auth/google/solicitudes"]);

async function request(method, path, { body, query, form, keepalive } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_URL}${path}${buildQuery(query)}`, {
    method,
    headers,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    // keepalive: la petición termina aunque se cierre la pestaña
    keepalive,
  });

  if (res.status === 204) return null;
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    // Token caducado o inválido: cerrar sesión y volver al login
    if (res.status === 401 && !(method === "POST" && RUTAS_PUBLICAS_AUTH.has(path))) {
      clearToken();
      localStorage.removeItem(SESION_KEY);
      if (!window.location.pathname.startsWith("/Acceso")) window.location.href = "/Acceso";
    }
    const message = (isJson && (data?.message || data?.error)) || data || `Error ${res.status}`;
    throw new ApiError(message, res.status, data);
  }
  return data;
}

// ─── Entidades aún sin backend ──────────────────────────────────────────────
// Si el endpoint de una entidad no existe todavía (404 en la colección), las
// lecturas devuelven [] para que las vistas que mezclan varias entidades sigan
// funcionando, y las escrituras fallan con un mensaje claro. Las secciones
// propias de esa entidad muestran <UnderConstruction> (ver components/shared).

export class NotImplementedError extends ApiError {
  constructor(entidad) {
    super("Esta función todavía está en construcción", 404, null);
    this.entidad = entidad;
    this.noImplementado = true;
  }
}

// Rutas de colección: un 404 en ellas solo puede significar "no existe el endpoint"
async function requestEntidad(entidad, method, path, opts, { esColeccion = false, vacioSiFalta = false } = {}) {
  if (isNotImplemented(entidad)) {
    if (vacioSiFalta) return [];
    throw new NotImplementedError(entidad);
  }
  try {
    const data = await request(method, path, opts);
    if (esColeccion) markImplemented(entidad);
    return data;
  } catch (e) {
    if (esColeccion && e instanceof ApiError && e.status === 404) {
      markNotImplemented(entidad);
      if (vacioSiFalta) return [];
      throw new NotImplementedError(entidad);
    }
    throw e;
  }
}

// ─── Tiempo real (Server-Sent Events) ───────────────────────────────────────
// Una única conexión compartida; cada evento es { entity, type, id, data }.

const listeners = new Map(); // entity -> Set<callback>
let eventSource = null;

function openEventSource() {
  if (eventSource) return;
  eventSource = new EventSource(`${API_URL}/events${buildQuery({ token: getToken() })}`);
  eventSource.onmessage = (msg) => {
    let event;
    try { event = JSON.parse(msg.data); } catch { return; }
    listeners.get(event.entity)?.forEach(cb => cb(event));
  };
}

function closeEventSourceIfIdle() {
  if (eventSource && [...listeners.values()].every(set => set.size === 0)) {
    eventSource.close();
    eventSource = null;
  }
}

function subscribe(entity, callback) {
  if (!listeners.has(entity)) listeners.set(entity, new Set());
  listeners.get(entity).add(callback);
  openEventSource();
  return () => {
    listeners.get(entity)?.delete(callback);
    closeEventSourceIfIdle();
  };
}

// ─── Entidades ──────────────────────────────────────────────────────────────

function entityClient(name) {
  const base = `/entities/${encodeURIComponent(name)}`;
  const req = (method, path, opts, flags) => requestEntidad(name, method, path, opts, flags);
  const lectura = { esColeccion: true, vacioSiFalta: true };
  const coleccion = { esColeccion: true };
  return {
    list: (sort, limit, skip) =>
      req("GET", base, { query: { sort, limit, skip } }, lectura),
    filter: (query = {}, sort, limit, skip) =>
      req("GET", base, { query: { ...query, sort, limit, skip } }, lectura),
    get: (id) => req("GET", `${base}/${id}`),
    create: (data) => req("POST", base, { body: data }, coleccion),
    bulkCreate: (items) => req("POST", `${base}/bulk`, { body: items }, coleccion),
    update: (id, data) => req("PATCH", `${base}/${id}`, { body: data }),
    delete: (id) => req("DELETE", `${base}/${id}`),
    // Acepta un array de ids o el formato heredado { id: { $in: [...] } }
    deleteMany: (idsOrQuery) => {
      const ids = Array.isArray(idsOrQuery) ? idsOrQuery : idsOrQuery?.id?.$in || [];
      return req("POST", `${base}/delete-many`, { body: { ids } }, coleccion);
    },
    schema: () => req("GET", `${base}/schema`, undefined, coleccion),
    subscribe: (callback) => subscribe(name, callback),
  };
}

const entityClients = {};

// api.entities.Integrante, api.entities[nombreDinamico], ...
const entities = new Proxy(entityClients, {
  get(target, name) {
    if (typeof name !== "string") return undefined;
    return (target[name] ??= entityClient(name));
  },
});

// ─── Auth ───────────────────────────────────────────────────────────────────

const auth = {
  async login(usuario, contrasena) {
    const { token, sesion } = await request("POST", "/auth/login", { body: { usuario, contrasena } });
    setToken(token);
    return sesion;
  },
  me: () => request("GET", "/auth/me"),
  // Público: [{ id, nombre, usuarioLogin }] para el selector rápido del login
  usuariosAcceso: () => request("GET", "/auth/usuarios"),
  google: {
    // Público: { clientId } (null si el acceso con Google no está configurado)
    config: () => request("GET", "/auth/google/config"),
    // Público. Cuenta vinculada: guarda el token y devuelve { sesion };
    // sin vincular: { vinculada: false, email, nombre, solicitud, miembros }
    async login(credential) {
      const res = await request("POST", "/auth/google", { body: { credential } });
      if (res?.token) {
        setToken(res.token);
        return { vinculada: true, sesion: res.sesion };
      }
      return res;
    },
    // Público: pide vincular la cuenta de Google al integrante (lo aprueba un admin)
    solicitar: (credential, integranteId) =>
      request("POST", "/auth/google/solicitudes", { body: { credential, integranteId } }),
    // Vincula / desvincula la cuenta de Google del usuario actual -> sesion
    vincular: (credential) => request("POST", "/auth/google/vinculo", { body: { credential } }),
    desvincular: () => request("DELETE", "/auth/google/vinculo"),
    // Admins
    solicitudes: () => request("GET", "/auth/google/solicitudes"),
    aprobar: (id) => request("POST", `/auth/google/solicitudes/${encodeURIComponent(id)}/aprobar`),
    rechazar: (id) => request("POST", `/auth/google/solicitudes/${encodeURIComponent(id)}/rechazar`),
    desvincularIntegrante: (integranteId) =>
      request("DELETE", `/auth/google/vinculo/${encodeURIComponent(integranteId)}`),
  },
  // Preferencias de interfaz del usuario actual (no del admin): { integranteId, data, updatedDate }.
  // 404 si aún no tiene ninguna guardada. save reemplaza el documento entero.
  preferences: {
    get: () => request("GET", "/auth/preferencias"),
    save: (data, { keepalive = false } = {}) => request("PUT", "/auth/preferencias", { body: data, keepalive }),
  },
  logout() {
    clearToken();
    eventSource?.close();
    eventSource = null;
  },
  isAuthenticated: () => !!getToken(),
};

// ─── Informes ───────────────────────────────────────────────────────────────

// Descarga binaria (Excel...). Mismo manejo de errores y 401 que request().
async function requestArchivo(path, query) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}${buildQuery(query)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const isJson = res.headers.get("content-type")?.includes("application/json");
    const data = isJson ? await res.json() : await res.text();
    if (res.status === 401) {
      clearToken();
      localStorage.removeItem(SESION_KEY);
      if (!window.location.pathname.startsWith("/Acceso")) window.location.href = "/Acceso";
    }
    throw new ApiError((isJson && (data?.message || data?.error)) || `Error ${res.status}`, res.status, data);
  }
  const nombre = /filename="?([^";]+)"?/.exec(res.headers.get("content-disposition") || "")?.[1];
  return { blob: await res.blob(), nombre };
}

const informes = {
  // Excel de contabilidad del periodo (fechas "AAAA-MM-DD"; sin ellas, el año en curso)
  contabilidad: ({ desde, hasta } = {}) => requestArchivo("/informes/contabilidad", { desde, hasta }),
  // Escribe ya el año en curso en la hoja de Google -> { url }. 503 si la sincronización está apagada
  sincronizarGoogleSheets: () => request("POST", "/informes/contabilidad/google-sheets"),
};

// ─── Archivos e IA ──────────────────────────────────────────────────────────

async function uploadFile({ file }) {
  const form = new FormData();
  form.append("file", file);
  return request("POST", "/files", { form }); // -> { file_url }
}

async function invokeLLM({ prompt, response_json_schema }) {
  const { result } = await request("POST", "/ai/llm", { body: { prompt, response_json_schema } });
  return result; // string, u objeto si se pasó response_json_schema
}

async function generateImage({ prompt }) {
  return request("POST", "/ai/image", { body: { prompt } }); // -> { url }
}

export const api = { entities, auth, informes, uploadFile, invokeLLM, generateImage };

// <UnderConstruction> pregunta por cada entidad con un listado de 1 elemento
configureProbe((entidad) => entities[entidad].list(undefined, 1));
