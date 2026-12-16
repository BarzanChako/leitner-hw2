import type { Result } from '../types';

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function err(error: string): { ok: false; error: string } {
  return { ok: false, error };
}
