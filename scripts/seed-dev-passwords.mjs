// Sets a local-only password on every synthetic seed user (emails ending in
// @propkeep.test) so you can sign in to the app as each role.
//
//   npm run db:seed        (also runs automatically after `npm run db:reset`)
//
// The password comes from SEED_DEMO_PASSWORD in the git-ignored .env.seed.local
// (kept out of .env.local, which Expo loads into its own process).
// If it is missing, a random one is generated and appended there. The password
// is never printed and never committed. Works only against local Supabase.

import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { createClient } from '@supabase/supabase-js';

const require = createRequire(import.meta.url);
const { getLocalSupabase } = require('./lib/local-supabase.cjs');

const ENV_FILE = '.env.seed.local';
const SEED_EMAIL_DOMAIN = '@propkeep.test';

function readSeedPassword() {
  if (existsSync(ENV_FILE)) {
    const line = readFileSync(ENV_FILE, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('SEED_DEMO_PASSWORD='));
    const value = line?.slice('SEED_DEMO_PASSWORD='.length).trim();
    if (value) {
      if (value.length < 12) throw new Error('SEED_DEMO_PASSWORD in .env.seed.local must be at least 12 characters.');
      return { password: value, generated: false };
    }
  }
  const password = randomBytes(12).toString('base64url'); // 16 chars
  appendFileSync(
    ENV_FILE,
    `\n# Local-only password for the synthetic @propkeep.test seed users (npm run db:seed).\nSEED_DEMO_PASSWORD=${password}\n`,
  );
  return { password, generated: true };
}

async function main() {
  const { apiUrl, secretKey } = getLocalSupabase();
  const { password, generated } = readSeedPassword();

  const admin = createClient(apiUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;

  const seedUsers = data.users.filter((u) => u.email?.endsWith(SEED_EMAIL_DOMAIN));
  if (seedUsers.length === 0) {
    throw new Error('No seed users found. Run `npx supabase db reset` first.');
  }

  for (const user of seedUsers) {
    const { error: updateError } = await admin.auth.admin.updateUserById(user.id, { password });
    if (updateError) throw new Error(`Could not set password for ${user.email}: ${updateError.message}`);
  }

  console.log(`Set the demo password on ${seedUsers.length} seed users:`);
  for (const user of seedUsers.sort((a, b) => (a.email ?? '').localeCompare(b.email ?? ''))) {
    console.log(`  ${user.email}`);
  }
  console.log(
    generated
      ? `Generated a new password and saved it as SEED_DEMO_PASSWORD in ${ENV_FILE} (git-ignored).`
      : `Password: SEED_DEMO_PASSWORD from ${ENV_FILE}.`,
  );
}

main().catch((err) => {
  console.error(`db:seed failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
