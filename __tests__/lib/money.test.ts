import { formatMoney, isSupportedCurrency, parseMoney, sumMinor } from '@/lib/money';

describe('parseMoney', () => {
  it.each([
    ['1250', 'PKR', 125000],
    ['1,250.5', 'PKR', 125050],
    ['1250.05', 'USD', 125005],
    ['0.01', 'USD', 1],
    ['0', 'USD', 0],
    ['  42.10  ', 'AED', 4210],
    ['007.5', 'GBP', 750],
    ['1500', 'JPY', 1500],
    ['1.234', 'KWD', 1234],
    ['10.', 'USD', 1000],
  ] as const)('parses %s %s → %d minor units', (input, currency, expected) => {
    expect(parseMoney(input, currency)).toEqual({ ok: true, minor: expected });
  });

  it('avoids floating-point error (0.1 + 0.2 style inputs)', () => {
    expect(parseMoney('0.29', 'USD')).toEqual({ ok: true, minor: 29 });
    expect(parseMoney('1.15', 'USD')).toEqual({ ok: true, minor: 115 });
  });

  it.each([
    ['', 'USD', 'Enter an amount.'],
    ['-5', 'USD', 'Amount cannot be negative.'],
    ['abc', 'USD', 'Enter a valid number.'],
    ['1e5', 'USD', 'Enter a valid number.'],
    ['1.2.3', 'USD', 'Enter a valid number.'],
    ['1.005', 'USD', 'Use at most 2 decimal places.'],
    ['10.5', 'JPY', 'JPY amounts cannot have decimals.'],
    ['99999999999999999', 'USD', 'Amount is too large.'],
  ] as const)('rejects %p for %s', (input, currency, error) => {
    expect(parseMoney(input, currency)).toEqual({ ok: false, error });
  });
});

describe('formatMoney', () => {
  it.each([
    [125050, 'PKR', 'PKR 1,250.50'],
    [1, 'USD', 'USD 0.01'],
    [0, 'USD', 'USD 0.00'],
    [-4210, 'AED', '-AED 42.10'],
    [123456789, 'USD', 'USD 1,234,567.89'],
    [1500, 'JPY', 'JPY 1,500'],
    [1234, 'KWD', 'KWD 1.234'],
  ] as const)('formats %d %s as %s', (minor, currency, expected) => {
    expect(formatMoney(minor, currency)).toBe(expected);
  });

  it('round-trips with parseMoney', () => {
    const parsed = parseMoney('98,765.43', 'USD');
    expect(parsed.ok && formatMoney(parsed.minor, 'USD')).toBe('USD 98,765.43');
  });

  it('rejects non-integer minor amounts', () => {
    expect(() => formatMoney(10.5, 'USD')).toThrow(RangeError);
  });
});

describe('sumMinor', () => {
  it('sums integer amounts', () => {
    expect(sumMinor([10, 20, 30])).toBe(60);
    expect(sumMinor([])).toBe(0);
  });

  it('rejects non-integers and overflow', () => {
    expect(() => sumMinor([1.5])).toThrow(RangeError);
    expect(() => sumMinor([Number.MAX_SAFE_INTEGER, 1])).toThrow(RangeError);
  });
});

describe('isSupportedCurrency', () => {
  it('accepts known ISO codes only', () => {
    expect(isSupportedCurrency('PKR')).toBe(true);
    expect(isSupportedCurrency('pkr')).toBe(false);
    expect(isSupportedCurrency('XYZ')).toBe(false);
    expect(isSupportedCurrency('toString')).toBe(false);
  });
});
