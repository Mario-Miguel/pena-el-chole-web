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
