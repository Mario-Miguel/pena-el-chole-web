// Tipos del cliente HTTP (client.js). El contrato está en backend/API.md.

/** Campos que el backend añade a todas las entidades. */
export interface EntidadBase {
  id: string;
  created_date: string;
  updated_date: string;
  created_by_id?: string | null;
}

/** Datos para crear: sin los campos que pone el backend. */
export type NuevaEntidad<T extends EntidadBase> = Omit<T, keyof EntidadBase>;
export type CambiosEntidad<T extends EntidadBase> = Partial<NuevaEntidad<T>>;

export type TipoEventoEntidad = "create" | "update" | "delete";

export interface EventoEntidad<T = unknown> {
  entity: string;
  type: TipoEventoEntidad;
  id: string;
  data?: T;
}

export interface EntityClient<T extends EntidadBase = EntidadBase & Record<string, any>> {
  /** `sort` es un campo, con `-` delante para orden descendente. */
  list(sort?: string, limit?: number, skip?: number): Promise<T[]>;
  filter(query?: Record<string, unknown>, sort?: string, limit?: number, skip?: number): Promise<T[]>;
  get(id: string): Promise<T>;
  create(data: NuevaEntidad<T> | Record<string, unknown>): Promise<T>;
  bulkCreate(items: Array<NuevaEntidad<T> | Record<string, unknown>>): Promise<T[]>;
  update(id: string, data: CambiosEntidad<T> | Record<string, unknown>): Promise<T>;
  delete(id: string): Promise<null>;
  deleteMany(ids: string[] | { id: { $in: string[] } }): Promise<unknown>;
  schema(): Promise<unknown>;
  subscribe(callback: (evento: EventoEntidad<T>) => void): () => void;
}

export interface Sesion {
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

export declare class NoImplementadoError extends ApiError {
  entidad: string;
  noImplementado: true;
}

export declare function getToken(): string | null;

export declare const api: {
  entities: Record<string, EntityClient>;
  auth: {
    login(usuario: string, contrasena: string): Promise<Sesion>;
    me(): Promise<Sesion>;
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
