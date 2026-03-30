import { query } from '../config/db.js';

const createUser = async ({ name, email, password }) => {
  const sql = `
    INSERT INTO users (name, email, password)
    VALUES ($1, $2, $3)
    RETURNING id, name, email, created_at
  `;

  const { rows } = await query(sql, [name, email.toLowerCase(), password]);
  return rows[0];
};

const findUserByEmail = async (email) => {
  if (!email) {
    return null;
  }

  const sql = 'SELECT * FROM users WHERE email = $1 LIMIT 1';
  const { rows } = await query(sql, [email.toLowerCase()]);
  return rows[0] || null;
};

const findUserById = async (id) => {
  const sql = 'SELECT id, name, email, created_at FROM users WHERE id = $1 LIMIT 1';
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
};

const updateUserById = async ({ userId, fields }) => {
  const entries = Object.entries(fields).filter(([, value]) => value !== undefined);

  if (!entries.length) {
    return findUserById(userId);
  }

  const sets = entries.map(([key], index) => `${key} = $${index + 1}`);
  const values = entries.map(([key, value]) => (key === 'email' ? String(value).toLowerCase() : value));

  const sql = `
    UPDATE users
    SET ${sets.join(', ')}
    WHERE id = $${values.length + 1}
    RETURNING id, name, email, created_at
  `;

  const { rows } = await query(sql, [...values, userId]);
  return rows[0] || null;
};

export default {
  createUser,
  findUserByEmail,
  findUserById,
  updateUserById,
};
