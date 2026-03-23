export interface NotActivatedError extends Error {
  code: 'ACCOUNT_NOT_ACTIVATED';
  email: string;
}

export function isNotActivatedError(err: unknown): err is NotActivatedError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as Record<string, unknown>).code === 'ACCOUNT_NOT_ACTIVATED' &&
    'email' in err &&
    typeof (err as Record<string, unknown>).email === 'string'
  );
}