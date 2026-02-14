require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:5432@localhost:5432/prakt4up',
});

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'full-init.sql'), 'utf8');
  await pool.query(sql);
  console.log('БД инициализирована успешно.');
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
