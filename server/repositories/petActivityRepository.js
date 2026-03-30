import { query } from '../config/db.js';

const createActivity = async ({ petId, activityType, description, distanceKm = null, metadata = {} }) => {
  const sql = `
    INSERT INTO pet_activities (pet_id, activity_type, description, distance_km, metadata)
    VALUES ($1, $2, $3, $4, $5::jsonb)
    RETURNING *
  `;

  const { rows } = await query(sql, [petId, activityType, description, distanceKm, JSON.stringify(metadata)]);
  return rows[0];
};

const getTimelineByPetId = async (petId, limit = 30) => {
  const sql = `
    SELECT *
    FROM pet_activities
    WHERE pet_id = $1
    ORDER BY created_at DESC
    LIMIT $2
  `;

  const { rows } = await query(sql, [petId, limit]);
  return rows;
};

export default {
  createActivity,
  getTimelineByPetId,
};
