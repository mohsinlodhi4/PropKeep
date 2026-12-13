/**
 * Money helpers. Amounts are always integer MINOR units (e.g. paisa, cents) — see ADR-006.
 * No floating-point arithmetic is used anywhere in this module.
 */

/** ISO-4217 minor-unit exponents for currencies the MVP supports. The database `currencies` table is authoritative. */
export const CURRENCY_MINOR_UNITS = {
  PKR: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  AED: 2,
  SAR: 2,
  CAD: 2,
  AUD: 2,
  JPY: 0,
  KWD: 3,
} as const;

export type CurrencyCode = keyof typeof CURRENCY_MINOR_UNITS;

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return Object.prototype.hasOwnProperty.call(CURRENCY_MINOR_UNITS, code);
}

export function minorUnitOf(currency: CurrencyCode): number {
  return CURRENCY_MINOR_UNITS[currency];
}

export type ParseMoneyResult = { ok: true; minor: number } | { ok: false; error: string };

/**
 * Parse a user-entered decimal string (e.g. "1,250.5") into minor units by string manipulation.
 * Rejects negatives, more decimal places than the currency allows, and values beyond safe integer range.
 */
export function parseMoney(input: string, currency: CurrencyCode): ParseMoneyResult {
  const exponent = minorUnitOf(currency);
  const cleaned = input.trim().replace(/,/g, '');

  if (cleaned === '') return { ok: false, error: 'Enter an amount.' };
  if (cleaned.startsWith('-')) return { ok: false, error: 'Amount cannot be negative.' };

  const match = /^(\d+)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) return { ok: false, error: 'Enter a valid number.' };

  const whole = match[1] ?? '0';
  const fraction = match[2] ?? '';
  if (fraction.length > exponent) {
    return {
      ok: false,
      error: exponent === 0 ? `${currency} amounts cannot have decimals.` : `Use at most ${exponent} decimal places.`,
    };
  }

  const digits = (whole + fraction.padEnd(exponent, '0')).replace(/^0+(?=\d)/, '');
  if (digits.length > 15) return { ok: false, error: 'Amount is too large.' };

  const minor = Number(digits);
  if (!Number.isSafeInteger(minor)) return { ok: false, error: 'Amount is too large.' };
  return { ok: true, minor };
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Format minor units as e.g. "PKR 1,250.50". Deterministic (no Intl), so output is identical on every device. */
export function formatMoney(minor: number, currency: CurrencyCode): string {
  if (!Number.isSafeInteger(minor)) {
    throw new RangeError(`formatMoney expects a safe integer of minor units, received ${minor}`);
  }
  const exponent = minorUnitOf(currency);
  const negative = minor < 0;
  const absolute = String(Math.abs(minor)).padStart(exponent + 1, '0');
  const wholeDigits = exponent === 0 ? absolute : absolute.slice(0, -exponent);
  const fractionDigits = exponent === 0 ? '' : absolute.slice(-exponent);
  const body = groupThousands(wholeDigits) + (fractionDigits ? `.${fractionDigits}` : '');
  return `${negative ? '-' : ''}${currency} ${body}`;
}

/** Sum minor-unit amounts, guarding against overflow beyond safe integers. */
export function sumMinor(amounts: readonly number[]): number {
  let total = 0;
  for (const amount of amounts) {
    if (!Number.isSafeInteger(amount)) throw new RangeError(`Invalid minor amount: ${amount}`);
    total += amount;
    if (!Number.isSafeInteger(total)) throw new RangeError('Monetary total exceeds safe integer range');
  }
  return total;
}
