import type { Result } from './types.js';

/** @internal */
export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

/** @internal */
export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}
