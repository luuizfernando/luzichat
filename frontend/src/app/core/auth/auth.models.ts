export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
  handle: string;
  initials: string;
}

export const API_ERROR_CODES = [
  'UNAUTHENTICATED',
  'VALIDATION_ERROR',
  'INVALID_CREDENTIALS',
  'ACCOUNT_LOCKED',
  'NOT_AUTHORIZED',
  'ALREADY_CONFIRMED',
  'INVALID_TEMPORARY_PASSWORD',
  'UNKNOWN',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export interface FirstAccessResult {
  email: string;
  temporaryPassword: string;
}

export const API_ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  UNAUTHENTICATED: 'Sua sessão terminou. Entre novamente.',
  VALIDATION_ERROR: 'Verifique os dados informados.',
  INVALID_CREDENTIALS: 'E-mail ou senha inválidos',
  ACCOUNT_LOCKED: 'Muitas tentativas. Tente novamente em alguns minutos.',
  NOT_AUTHORIZED: 'Este e-mail não tem acesso ao Luzichat.',
  ALREADY_CONFIRMED:
    'Este e-mail já foi confirmado. Fale com o administrador para liberar um novo acesso.',
  INVALID_TEMPORARY_PASSWORD: 'Senha temporária inválida',
  UNKNOWN: 'Não foi possível concluir agora. Tente novamente.',
};

export function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === 'string' && (API_ERROR_CODES as readonly string[]).includes(value);
}

export function toApiError(error: unknown): ApiError {
  const body = typeof error === 'object' && error !== null && 'error' in error ? error.error : null;
  const code =
    typeof body === 'object' && body !== null && 'code' in body && isApiErrorCode(body.code)
      ? body.code
      : 'UNKNOWN';
  return { code, message: API_ERROR_MESSAGES[code] };
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    isApiErrorCode(value.code) &&
    'message' in value &&
    typeof value.message === 'string'
  );
}
