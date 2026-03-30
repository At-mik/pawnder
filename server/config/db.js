import pg from 'pg';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

let pool = null;

if (connectionString) {
  pool = new Pool({
    connectionString,
    ssl:
      process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }
        : false,
  });

  pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL pool error:', error.message);
  });
} else {
  console.warn('Database not connected');
}

const sleep = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

const query = async (text, params = []) => {
  if (!pool) {
    const error = new Error('Database not connected');
    error.statusCode = 503;
    throw error;
  }

  return pool.query(text, params);
};

const testConnection = async ({ retries = 3, delayMs = 2000 } = {}) => {
  if (!pool) {
    console.warn('Database not connected');
    return false;
  }

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      console.log('Database connected');
      return true;
    } catch (error) {
      const reason = error?.message || 'unknown database error';
      console.warn(
        `Database connection attempt ${attempt}/${retries} failed: ${reason}`,
      );

      if (attempt < retries) {
        await sleep(delayMs);
      }
    }
  }

  console.warn('Database not connected');
  return false;
};

export { query, testConnection };

export default pool;
