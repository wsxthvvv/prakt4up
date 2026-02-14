const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:5432@localhost:5432/prakt4up',
});

module.exports = { pool };
