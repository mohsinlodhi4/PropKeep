import { AppError, isRetryable, toAppError } from '@/lib/errors';

describe('toAppError', () => {
  it('passes AppError through unchanged', () => {
    const original = new AppError('forbidden', 'nope');
    expect(toAppError(original)).toBe(original);
  });

  it.each([
    ['23505', 'conflict'],
    ['23P01', 'conflict'],
    ['23514', 'validation'],
    ['42501', 'forbidden'],
    ['PGRST116', 'not_found'],
    ['PGRST301', 'auth'],
  ])('maps Postgres/PostgREST code %s → %s', (code, expected) => {
    const error = toAppError({ code, message: 'internal detail: relation "x" violates ...' });
    expect(error.code).toBe(expected);
    // Raw database messages are not shown to users.
    expect(error.message).not.toMatch(/internal detail/);
  });

  it('surfaces messages from deliberate SQL exceptions (P0001)', () => {
    expect(toAppError({ code: 'P0001', message: 'Lease end date must be after start date' }).message).toBe(
      'Lease end date must be after start date',
    );
  });

  it('maps auth errors', () => {
    const error = toAppError({ name: 'AuthApiError', message: 'Invalid login credentials', status: 400 });
    expect(error.code).toBe('auth');
    expect(error.message).toBe('Invalid login credentials');
  });

  it('maps network failures', () => {
    expect(toAppError(new TypeError('Network request failed')).code).toBe('network');
    expect(toAppError({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' }).code).toBe('network');
  });

  it('maps HTTP statuses', () => {
    expect(toAppError({ status: 403 }).code).toBe('forbidden');
    expect(toAppError({ status: 404 }).code).toBe('not_found');
  });

  it('falls back to unknown for anything else', () => {
    expect(toAppError('boom').code).toBe('unknown');
    expect(toAppError(null).code).toBe('unknown');
  });
});

describe('isRetryable', () => {
  it('retries only transient failures', () => {
    expect(isRetryable(new TypeError('Network request failed'))).toBe(true);
    expect(isRetryable({ code: '42501' })).toBe(false);
    expect(isRetryable({ code: '23505' })).toBe(false);
  });
});
