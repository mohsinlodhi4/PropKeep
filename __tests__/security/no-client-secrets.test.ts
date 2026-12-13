/**
 * Static guard: privileged keys or secret env names must never be referenced from shipped app code.
 * Complements the ESLint rules (which only see literals) by scanning the raw source text.
 */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');
const SRC = path.join(ROOT, 'src');

// The env validator legitimately names these patterns in order to reject them.
const ALLOWED_FILES = new Set([path.join(SRC, 'lib', 'env.ts')]);

const FORBIDDEN = [/service_role/i, /SERVICE_ROLE_KEY/, /sb_secret_/, /EXPO_ACCESS_TOKEN/, /EXPO_PUBLIC_[A-Z_]*(SECRET|SERVICE|PASSWORD)/];

function listSourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.(ts|tsx|js|jsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('no privileged secrets in client code', () => {
  const files = listSourceFiles(SRC).filter((file) => !ALLOWED_FILES.has(file));

  it('finds source files to scan', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(FORBIDDEN.map((pattern) => [pattern.source, pattern] as const))('no source file matches %s', (_name, pattern) => {
    const offenders = files.filter((file) => pattern.test(fs.readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('.env.example contains no values', () => {
    const lines = fs
      .readFileSync(path.join(ROOT, '.env.example'), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.trim() && !line.trim().startsWith('#'));
    for (const line of lines) expect(line).toMatch(/^[A-Z0-9_]+=$/);
  });
});
