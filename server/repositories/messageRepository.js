import { query } from '../config/db.js';

const createMessage = async ({ matchId, senderId, message }) => {
  const sql = `
    WITH inserted AS (
      INSERT INTO messages (match_id, sender_id, message)
      VALUES ($1, $2, $3)
      RETURNING id, match_id, sender_id, message, created_at
    )
    SELECT
      i.id,
      i.match_id,
      i.sender_id,
      u.name AS sender_name,
      i.message,
      i.created_at
    FROM inserted i
    JOIN users u ON u.id = i.sender_id
  `;

  const { rows } = await query(sql, [matchId, senderId, message]);
  return rows[0];
};

const getMessagesByMatchId = async (matchId) => {
  const sql = `
    SELECT
      m.id,
      m.match_id,
      m.sender_id,
      u.name AS sender_name,
      m.message,
      m.created_at
    FROM messages m
    JOIN users u ON u.id = m.sender_id
    WHERE m.match_id = $1
    ORDER BY m.created_at ASC
  `;

  const { rows } = await query(sql, [matchId]);
  return rows;
};

export default {
  createMessage,
  getMessagesByMatchId,
};
