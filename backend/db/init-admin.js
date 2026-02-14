require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:5432@localhost:5432/prakt4up',
});

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@soundwave.ru';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role_name)
     VALUES ('Администратор', $1, $2, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = $2, role_name = 'admin'`,
    [email, hash]
  );
  console.log('Администратор создан:', email);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
