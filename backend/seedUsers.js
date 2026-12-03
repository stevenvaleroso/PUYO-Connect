import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db from './config/db.js';

const SEED_USERS = [
  {
    full_name: 'Operations Lead',
    username: 'ops_potrero',
    plainPassword: 'PuyoOps#2026',
    role: 'OPERATIONS',
    position_label: 'OPERATIONS OFFICER',
  },
  {
    full_name: 'Finance Officer',
    username: 'finance_potrero',
    plainPassword: 'PuyoFin#2026',
    role: 'FINANCIAL',
    position_label: 'FINANCE OFFICER',
  },
  {
    full_name: 'Secretariat Lead',
    username: 'sec_potrero',
    plainPassword: 'PuyoSec#2026',
    role: 'SECRETARIAT',
    position_label: 'SECRETARIAT',
  },
  {
    full_name: 'Executive Director',
    username: 'exec_potrero',
    plainPassword: 'PuyoExec#2026',
    role: 'OVERALL',
    position_label: 'EXECUTIVE DIRECTOR',
  },
  {
    full_name: 'SK Chairperson',
    username: 'skchair_potrero',
    plainPassword: 'PuyoChair#2026',
    role: 'OVERALL',
    position_label: 'SK CHAIRMAN',
  },
];

async function seedUsers() {
  if (!Array.isArray(SEED_USERS) || SEED_USERS.length === 0) {
    throw new Error('SEED_USERS cannot be empty.');
  }

  for (const user of SEED_USERS) {
    const passwordHash = await bcrypt.hash(user.plainPassword, 10);

    await db.query(
      `INSERT INTO users (full_name, username, password_hash, role, position_label)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         full_name = VALUES(full_name),
         password_hash = VALUES(password_hash),
         role = VALUES(role),
         position_label = VALUES(position_label)`,
      [user.full_name, user.username, passwordHash, user.role, user.position_label]
    );
  }
}

async function run() {
  try {
    await seedUsers();
    console.log(`Seeded ${SEED_USERS.length} role users successfully.`);
    process.exitCode = 0;
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    if (db && typeof db.end === 'function') {
      await db.end().catch(() => {});
    }
  }
}

run();