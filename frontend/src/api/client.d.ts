// Tipos del cliente HTTP (client.js). El contrato está en backend/API.md.

/** Campos que el backend añade a todas las entidades. */
export interface EntityBase {
  id: string;
  created_date: string;
  updated_date: string;
  created_by_id?: string | null;
}

/** Datos para crear: sin los campos que pone el backend. */
export type NewEntity<T extends EntityBase> = Omit<T, keyof EntityBase>;
export type EntityChanges<T extends EntityBase> = Partial<NewEntity<T>>;

export type EntityEventType = "create" | "update" | "delete";

export interface EntityEvent<T = unknown> {
  entity: string;
  type: EntityEventType;
  id: string;
  data?: T;
}

export interface EntityClient<T extends EntityBase = EntityBase & Record<string, any>> {
  /** `sort` es un campo, con `-` delante para orden descendente. */
  list(sort?: string, limit?: number, skip?: number): Promise<T[]>;
  filter(query?: Record<string, unknown>, sort?: string, limit?: number, skip?: number): Promise<T[]>;
  get(id: string): Promise<T>;
  create(data: NewEntity<T> | Record<string, unknown>): Promise<T>;
  bulkCreate(items: Array<NewEntity<T> | Record<string, unknown>>): Promise<T[]>;
  update(id: string, data: EntityChanges<T> | Record<string, unknown>): Promise<T>;
  delete(id: string): Promise<null>;
  deleteMany(ids: string[] | { id: { $in: string[] } }): Promise<unknown>;
  schema(): Promise<unknown>;
  subscribe(callback: (evento: EntityEvent<T>) => void): () => void;
}

export interface Session {
  integranteId: string;
  nombre: string;
  cargo?: string | null;
  avatarUrl?: string | null;
  esAdmin: boolean;
  soloLectura?: boolean;
  /** Email de la cuenta de Google vinculada, o null. */
  googleEmail?: string | null;
}

/** Estado de una solicitud para vincular una cuenta de Google a un integrante. */
export type GoogleLinkStatus = "pendiente" | "rechazada";

export interface GoogleLinkRequest {
  id: string;
  integranteId: string;
  integranteNombre: string;
  email: string;
  /** Nombre que figura en la cuenta de Google. */
  nombreGoogle?: string | null;
  estado: GoogleLinkStatus;
  created_date: string;
}

/** Respuesta de `POST /auth/google` cuando la cuenta aún no está vinculada. */
export interface GoogleUnlinked {
  vinculada: false;
  email: string;
  nombre?: string | null;
  /** La última solicitud de esta cuenta de Google, si hay. */
  solicitud: GoogleLinkRequest | null;
  /** Integrantes que se pueden pedir (sin cuenta de Google vinculada). */
  miembros: Array<{ id: string; nombre: string }>;
}

export type GoogleLoginResult = { vinculada: true; sesion: Session } | GoogleUnlinked;

/** Preferencias de interfaz de un integrante (`/auth/preferencias`). */
export interface UserPreferences {
  integranteId: string;
  /** Clave de localStorage → valor (JSON ya interpretado). */
  data: Record<string, unknown>;
  updatedDate: string | null;
}

export declare class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown);
}

export declare class NotImplementedError extends ApiError {
  entidad: string;
  noImplementado: true;
}

export declare function getToken(): string | null;

export declare const api: {
  entities: Record<string, EntityClient>;
  auth: {
    login(usuario: string, contrasena: string): Promise<Session>;
    me(): Promise<Session>;
    usuariosAcceso(): Promise<Array<{ id: string; nombre: string; usuarioLogin: string }>>;
    google: {
      config(): Promise<{ clientId: string | null }>;
      login(credential: string): Promise<GoogleLoginResult>;
      solicitar(credential: string, integranteId: string): Promise<GoogleLinkRequest>;
      vincular(credential: string): Promise<Session>;
      desvincular(): Promise<Session>;
      solicitudes(): Promise<GoogleLinkRequest[]>;
      aprobar(id: string): Promise<null>;
      rechazar(id: string): Promise<null>;
      desvincularIntegrante(integranteId: string): Promise<null>;
    };
    preferences: {
      /** ApiError 404 si el usuario aún no tiene preferencias guardadas. */
      get(): Promise<UserPreferences>;
      save(data: Record<string, unknown>, opciones?: { keepalive?: boolean }): Promise<UserPreferences>;
    };
    logout(): void;
    isAuthenticated(): boolean;
  };
  informes: {
    /** Excel de contabilidad. Fechas "AAAA-MM-DD"; sin ellas, el año en curso. */
    contabilidad(periodo?: { desde?: string; hasta?: string }): Promise<{ blob: Blob; nombre?: string }>;
    /** Escribe ya el año en curso en la hoja de Google. ApiError 503 si la sincronización está apagada. */
    sincronizarGoogleSheets(): Promise<{ url: string }>;
  };
  uploadFile(args: { file: File | Blob }): Promise<{ file_url: string }>;
  invokeLLM<R = string>(args: { prompt: string; response_json_schema?: unknown }): Promise<R>;
  generateImage(args: { prompt: string }): Promise<{ url: string }>;
};
