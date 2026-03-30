import { query } from '../config/db.js';

const normalizePair = (petA, petB) => {
  const pet1Id = Number(petA) < Number(petB) ? Number(petA) : Number(petB);
  const pet2Id = Number(petA) < Number(petB) ? Number(petB) : Number(petA);
  return { pet1Id, pet2Id };
};

const createMatchIfNotExists = async (petA, petB) => {
  const { pet1Id, pet2Id } = normalizePair(petA, petB);

  const sql = `
    WITH inserted AS (
      INSERT INTO matches (pet1_id, pet2_id)
      VALUES ($1, $2)
      ON CONFLICT (pet1_id, pet2_id) DO NOTHING
      RETURNING *
    )
    SELECT * FROM inserted
    UNION ALL
    SELECT * FROM matches WHERE pet1_id = $1 AND pet2_id = $2
    LIMIT 1
  `;

  const { rows } = await query(sql, [pet1Id, pet2Id]);
  return rows[0] || null;
};

const getMatchesForUser = async (userId) => {
  const sql = `
    SELECT
      m.id AS match_id,
      m.created_at AS match_created_at,
      p1.id AS pet1_id,
      p1.name AS pet1_name,
      p1.breed AS pet1_breed,
      p1.age AS pet1_age,
      p1.gender AS pet1_gender,
      p1.bio AS pet1_bio,
      p1.photo_url AS pet1_photo_url,
      p1.photo_urls AS pet1_photo_urls,
      p1.latitude AS pet1_latitude,
      p1.longitude AS pet1_longitude,
      u1.id AS owner1_id,
      u1.name AS owner1_name,
      u1.email AS owner1_email,
      p2.id AS pet2_id,
      p2.name AS pet2_name,
      p2.breed AS pet2_breed,
      p2.age AS pet2_age,
      p2.gender AS pet2_gender,
      p2.bio AS pet2_bio,
      p2.photo_url AS pet2_photo_url,
      p2.photo_urls AS pet2_photo_urls,
      p2.latitude AS pet2_latitude,
      p2.longitude AS pet2_longitude,
      u2.id AS owner2_id,
      u2.name AS owner2_name,
      u2.email AS owner2_email
    FROM matches m
    JOIN pets p1 ON p1.id = m.pet1_id
    JOIN users u1 ON u1.id = p1.owner_id
    JOIN pets p2 ON p2.id = m.pet2_id
    JOIN users u2 ON u2.id = p2.owner_id
    WHERE p1.owner_id = $1 OR p2.owner_id = $1
    ORDER BY m.created_at DESC
  `;

  const { rows } = await query(sql, [userId]);
  return rows;
};

const userHasAccessToMatch = async ({ userId, matchId }) => {
  const sql = `
    SELECT m.id
    FROM matches m
    JOIN pets p1 ON p1.id = m.pet1_id
    JOIN pets p2 ON p2.id = m.pet2_id
    WHERE m.id = $1
      AND (p1.owner_id = $2 OR p2.owner_id = $2)
    LIMIT 1
  `;

  const { rows } = await query(sql, [matchId, userId]);
  return Boolean(rows[0]);
};

export default {
  createMatchIfNotExists,
  getMatchesForUser,
  userHasAccessToMatch,
};
