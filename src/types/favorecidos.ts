export type DocumentType = 'CPF' | 'CNPJ';

export interface FavorecidoDTO {
  id: string;
  organizationId: string;
  name: string;
  document: string | null;
  documentType: DocumentType | null;
  zipCode: string | null;
  street: string | null;
  number: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  email: string | null;
  pixKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

export interface FavorecidosListResponse {
  data: FavorecidoDTO[];
  pagination: Pagination;
}

/** Query params accepted by `GET /favorecidos` besides `organizationId`. */
export interface ListFavorecidosParams {
  page?: number;
  limit?: number;
  /** Case-insensitive substring match on the name (backend `iLike`). */
  name?: string;
  /** Substring match on the digits-only document (backend `iLike`). */
  document?: string;
}

export interface CreateFavorecidoInput {
  organizationId: string;
  name: string;
  document?: string | null;
  zipCode?: string | null;
  street?: string | null;
  number?: string | null;
  city?: string | null;
  state?: string | null;
  phone?: string | null;
  email?: string | null;
  pixKey?: string | null;
}

export interface UpdateFavorecidoInput {
  id: string;
  organizationId: string;
  name?: string;
  document?: string | null;
  zipCode?: string | null;
  street?: string | null;
  number?: string | null;
  city?: string | null;
  state?: string | null;
  phone?: string | null;
  email?: string | null;
  pixKey?: string | null;
}

// FavorecidoFormData is derived from the Zod schema — see
// `@/schemas/favorecido-form-schema` (single source of truth).
