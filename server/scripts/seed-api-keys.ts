/**
 * Seed script: creates a seed admin user (if needed) and generates two API keys
 * for headless/agent access.
 *
 * Usage:
 *   npx ts-node scripts/seed-api-keys.ts
 *
 * Requires DATABASE_URL (or POSTGRES_* vars) to be set so the pg Pool can connect.
 * Outputs the raw API keys — save them immediately; they are never shown again.
 */

import { pool } from '../src/utils/database';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 10;

// --- Seed company (must match init.sql seed) ---
const SEED_COMPANY_NAME = 'Brew & Co Cafe';

// --- Seed admin user ---
const SEED_ADMIN = {
  email: 'admin@brewco.test',
  password: 'Admin123!',
  first_name: 'Admin',
  last_name: 'User',
};

// --- Pre-generated API keys (raw keys shown below — save them) ---
//
//   AI Agent:     msk_b5b9b612a4f4924c59fd8a5efc41da02df8e646e555863046da368dcae905f16
//   Development:  msk_7fb6a88a0a620e658599680bfb8992ee21ca38ecae2461e71e2ac750e60a22cf
//
const KEY_DEFS = [
  {
    label: 'AI Agent (full access)',
    scope_role: null,
    expires_at: null,
    raw_key:
      'msk_b5b9b612a4f4924c59fd8a5efc41da02df8e646e555863046da368dcae905f16',
    key_prefix: 'msk_b5b9b61',
    key_hash: '$2a$10$S2ge1cQY6jtrYITcSYL5..q9sC73rxDRcEvzBz5WD9nBwchYqouwq',
  },
  {
    label: 'Development (full access)',
    scope_role: null,
    expires_at: null,
    raw_key:
      'msk_7fb6a88a0a620e658599680bfb8992ee21ca38ecae2461e71e2ac750e60a22cf',
    key_prefix: 'msk_7fb6a88',
    key_hash: '$2a$10$d0y7g7KKVi5cahHzMMN.DOR3y.719KwKnV7Kf7TPsLqm8wJYvHG.i',
  },
];

async function main(): Promise<void> {
  console.log('Connecting to database...');

  // 1. Find or create the seed company
  const { rows: companies } = await pool.query<{ id: string; name: string }>(
    `SELECT id, name FROM companies WHERE name = $1`,
    [SEED_COMPANY_NAME],
  );

  let companyId: string;
  if (companies.length === 0) {
    const { rows: newCo } = await pool.query<{ id: string }>(
      `INSERT INTO companies (name) VALUES ($1) RETURNING id`,
      [SEED_COMPANY_NAME],
    );
    companyId = newCo[0].id;
    console.log(`Created company: ${SEED_COMPANY_NAME} (${companyId})`);
  } else {
    companyId = companies[0].id;
    console.log(`Found company: ${SEED_COMPANY_NAME} (${companyId})`);
  }

  // 2. Find or create the seed admin user
  const { rows: profiles } = await pool.query<{ id: string; email: string }>(
    `SELECT id, email FROM profiles WHERE email = $1`,
    [SEED_ADMIN.email],
  );

  let adminId: string;
  if (profiles.length === 0) {
    const passwordHash = await bcrypt.hash(SEED_ADMIN.password, BCRYPT_ROUNDS);
    const { rows: newProfile } = await pool.query<{ id: string }>(
      `INSERT INTO profiles (email, password_hash, first_name, last_name, role, company_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [
        SEED_ADMIN.email,
        passwordHash,
        SEED_ADMIN.first_name,
        SEED_ADMIN.last_name,
        'Admin',
        companyId,
      ],
    );
    adminId = newProfile[0].id;
    console.log(`Created admin user: ${SEED_ADMIN.email} (${adminId})`);
    console.log(`  Password: ${SEED_ADMIN.password}`);
  } else {
    adminId = profiles[0].id;
    console.log(`Found admin user: ${SEED_ADMIN.email} (${adminId})`);
  }

  // 3. Create API keys
  console.log('\n--- API Keys ---\n');

  for (const def of KEY_DEFS) {
    // Check if this key already exists (by prefix + label)
    const { rows: existing } = await pool.query<{ id: string }>(
      `SELECT id FROM api_keys WHERE key_prefix = $1 AND label = $2 AND is_active = true`,
      [def.key_prefix, def.label],
    );

    if (existing.length > 0) {
      console.log(`Key already exists: ${def.label} (${existing[0].id})`);
      console.log(`  Raw key: ${def.raw_key}`);
      console.log('');
      continue;
    }

    const { rows: keyRows } = await pool.query<{
      id: string;
      created_at: string;
    }>(
      `INSERT INTO api_keys (company_id, created_by, key_hash, key_prefix, label, scope_role, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, created_at`,
      [
        companyId,
        adminId,
        def.key_hash,
        def.key_prefix,
        def.label,
        def.scope_role,
        def.expires_at,
      ],
    );

    const key = keyRows[0];
    console.log(`Label:      ${def.label}`);
    console.log(`ID:         ${key.id}`);
    console.log(`Raw key:    ${def.raw_key}`);
    console.log(`Scope:      ${def.scope_role ?? 'Full company access'}`);
    console.log(`Created:    ${key.created_at}`);
    console.log('');
  }

  console.log('Done. Save the raw keys above — they will not be shown again.');
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
