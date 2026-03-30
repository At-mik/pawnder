import { query } from '../config/db.js';

const normalizePair = (petA, petB) => {
  const pet1Id = Number(petA) < Number(petB) ? Number(petA) : Number(petB);
  const pet2Id = Number(petA) < Number(petB) ? Number(petB) : Number(petA);
  return { pet1Id, pet2Id };
};

const findRecentCrossPath = async ({ petA, petB, minutes = 30 }) => {
  const { pet1Id, pet2Id } = normalizePair(petA, petB);

  const sql = `
    SELECT id
    FROM cross_paths
    WHERE pet1_id = $1
      AND pet2_id = $2
      AND timestamp >= NOW() - ($3::text || ' minutes')::interval
    ORDER BY timestamp DESC
    LIMIT 1
  `;

  const { rows } = await query(sql, [pet1Id, pet2Id, minutes]);
  return rows[0] || null;
};

const createCrossPath = async ({ petA, petB, latitude, longitude, timestamp = new Date() }) => {
  const { pet1Id, pet2Id } = normalizePair(petA, petB);

  const sql = `
    INSERT INTO cross_paths (pet1_id, pet2_id, latitude, longitude, timestamp)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;

  const { rows } = await query(sql, [pet1Id, pet2Id, latitude, longitude, timestamp]);
  return rows[0];
};

export default {
  findRecentCrossPath,
  createCrossPath,
};
