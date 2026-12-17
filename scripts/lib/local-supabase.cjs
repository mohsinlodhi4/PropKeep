// Reads the URL and keys of the LOCAL Supabase stack at runtime from
// `npx supabase status -o env`. Used by dev scripts and integration tests only
// (never by app code). Keys are never written to disk or printed.
//
// Safety: refuses to return anything unless the API URL points at this
// machine, so a privileged key for a hosted project can never be used here.

const { execSync } = require('node:child_process');

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

function parseEnvOutput(output) {
  const values = {};
  for (const line of output.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)="?(.*?)"?$/.exec(line.trim());
    if (match) values[match[1]] = match[2];
  }
  return values;
}

/**
 * @returns {{ apiUrl: string, publishableKey: string, secretKey: string }}
 */
function getLocalSupabase() {
  let output;
  try {
    output = execSync('npx supabase status -o env', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
  } catch {
    throw new Error(
      'Local Supabase is not running. Start Docker Desktop, then run `npx supabase start`.',
    );
  }

  const values = parseEnvOutput(output);
  const apiUrl = values.API_URL;
  const publishableKey = values.PUBLISHABLE_KEY || values.ANON_KEY;
  const secretKey = values.SECRET_KEY || values.SERVICE_ROLE_KEY;

  if (!apiUrl || !publishableKey || !secretKey) {
    throw new Error('Could not read API_URL and keys from `npx supabase status -o env`.');
  }
  if (!LOCAL_HOSTS.has(new URL(apiUrl).hostname)) {
    throw new Error(`Refusing to use a non-local Supabase URL (${apiUrl}).`);
  }
  return { apiUrl, publishableKey, secretKey };
}

module.exports = { getLocalSupabase, parseEnvOutput };
