import { query } from '../config/db.js';

const getNearbyServices = async ({ latitude, longitude, radiusKm = 8, limit = 30 }) => {
  const sql = `
    SELECT *
    FROM (
      SELECT
        ps.*,
        (
          6371 * acos(
            LEAST(
              1,
              GREATEST(
                -1,
                cos(radians($1)) * cos(radians(ps.latitude)) * cos(radians(ps.longitude) - radians($2))
                + sin(radians($1)) * sin(radians(ps.latitude))
              )
            )
          )
        ) AS distance_km
      FROM pet_services ps
    ) nearby
    WHERE nearby.distance_km <= $3
    ORDER BY nearby.distance_km ASC
    LIMIT $4
  `;

  const { rows } = await query(sql, [latitude, longitude, radiusKm, limit]);
  return rows;
};

const getAllServices = async () => {
  const sql = 'SELECT * FROM pet_services ORDER BY created_at DESC';
  const { rows } = await query(sql);
  return rows;
};

export default {
  getNearbyServices,
  getAllServices,
};
