/**
 * Single error shape used across services, hooks and UI.
 * Services throw AppError; screens render `message` (user-safe) and may branch on `code`.
 */
export type AppErrorCode =
  | 'network'
  | 'auth'
  | 'forbidden'
  | 'not_found'
  | 'validation'
  | 'conflict'
  | 'config'
  | 'unknown';

export class AppError extends Error {
  readonly code: AppErrorCode;
  override readonly cause?: unknown;

  constructor(code: AppErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
  }
}

const DEFAULT_MESSAGES: Record<AppErrorCode, string> = {
  network: 'Could not reach the server. Check your internet connection and try again.',
  auth: 'Your session has expired or your credentials are invalid. Please sign in again.',
  forbidden: 'You do not have permission to perform this action.',
  not_found: 'The requested record was not found.',
  validation: 'Some of the information provided is invalid.',
  conflict: 'This record conflicts with an existing one.',
  config: 'The app is not configured correctly.',
  unknown: 'Something went wrong. Please try again.',
};

export function defaultMessage(code: AppErrorCode): string {
  return DEFAULT_MESSAGES[code];
}

type ErrorLike = { code?: unknown; status?: unknown; message?: unknown; name?: unknown };

/** PostgreSQL SQLSTATE / PostgREST codes → AppErrorCode. */
const POSTGRES_CODES: Record<string, AppErrorCode> = {
  '23505': 'conflict', // unique_violation
  '23P01': 'conflict', // exclusion_violation (e.g. overlapping leases)
  '23503': 'validation', // foreign_key_violation
  '23502': 'validation', // not_null_violation
  '23514': 'validation', // check_violation
  '22P02': 'validation', // invalid_text_representation
  '22003': 'validation', // numeric_value_out_of_range
  '42501': 'forbidden', // insufficient_privilege / RLS violation
  P0001: 'validation', // raise_exception from our SQL functions
  PGRST116: 'not_found', // .single() returned no rows
  PGRST301: 'auth', // JWT expired / invalid
  PGRST303: 'auth',
};

/**
 * Normalise anything thrown by fetch, supabase-js (PostgrestError, AuthError, StorageError) or our code.
 * Server messages are only surfaced for validation errors raised deliberately by our SQL (P0001),
 * because other database messages can leak schema details.
 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  const e = (typeof error === 'object' && error !== null ? error : {}) as ErrorLike;
  const message = typeof e.message === 'string' ? e.message : '';
  const name = typeof e.name === 'string' ? e.name : '';

  if (typeof e.code === 'string' && e.code in POSTGRES_CODES) {
    const code = POSTGRES_CODES[e.code] ?? 'unknown';
    const userMessage = e.code === 'P0001' && message ? message : defaultMessage(code);
    return new AppError(code, userMessage, error);
  }

  if (name === 'AuthApiError' || name === 'AuthSessionMissingError' || name.startsWith('Auth')) {
    if (name === 'AuthRetryableFetchError') {
      return new AppError('network', defaultMessage('network'), error);
    }
    return new AppError('auth', message || defaultMessage('auth'), error);
  }

  if (
    (error instanceof TypeError && /network|fetch/i.test(message)) ||
    /Network request failed|Failed to fetch/i.test(message)
  ) {
    return new AppError('network', defaultMessage('network'), error);
  }

  if (typeof e.status === 'number') {
    if (e.status === 401) return new AppError('auth', defaultMessage('auth'), error);
    if (e.status === 403) return new AppError('forbidden', defaultMessage('forbidden'), error);
    if (e.status === 404) return new AppError('not_found', defaultMessage('not_found'), error);
    if (e.status === 409) return new AppError('conflict', defaultMessage('conflict'), error);
  }

  return new AppError('unknown', defaultMessage('unknown'), error);
}

/** Errors that will not succeed on retry. */
export function isRetryable(error: unknown): boolean {
  const { code } = toAppError(error);
  return code === 'network' || code === 'unknown';
}
