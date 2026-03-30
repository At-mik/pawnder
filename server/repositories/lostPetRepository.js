import { query } from '../config/db.js';

const createLostAlert = async ({
  petId,
  reporterGuardianId,
  message,
  lastSeenLocation,
  latitude,
  longitude,
}) => {
  const sql = `
    INSERT INTO lost_pet_alerts (
      pet_id,
      reporter_guardian_id,
      message,
      last_seen_location,
      latitude,
      longitude
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;

  const { rows } = await query(sql, [
    petId,
    reporterGuardianId,
    message,
    lastSeenLocation,
    latitude,
    longitude,
  ]);

  return rows[0];
};

const getLostAlertById = async (alertId) => {
  const sql = `
    SELECT
      lpa.*,
      p.owner_id,
      g.user_id AS reporter_user_id
    FROM lost_pet_alerts lpa
    JOIN pets p ON p.id = lpa.pet_id
    LEFT JOIN guardians g ON g.guardian_id = lpa.reporter_guardian_id
    WHERE lpa.id = $1
    LIMIT 1
  `;

  const { rows } = await query(sql, [alertId]);
  return rows[0] || null;
};

const updateLostAlertStatus = async ({ alertId, status }) => {
  const sql = `
    UPDATE lost_pet_alerts
    SET status = $1
    WHERE id = $2
    RETURNING *
  `;

  const { rows } = await query(sql, [status, alertId]);
  return rows[0] || null;
};

const getLostAlerts = async ({ status = 'ACTIVE', latitude = null, longitude = null, radiusKm = 10 }) => {
  if (latitude === null || longitude === null) {
    const sql = `
      SELECT
        lpa.*,
        p.name AS pet_name,
        p.breed AS pet_breed,
        p.photo_url AS pet_photo_url,
        p.passport_id
      FROM lost_pet_alerts lpa
      JOIN pets p ON p.id = lpa.pet_id
      WHERE lpa.status = $1
      ORDER BY lpa.created_at DESC
      LIMIT 80
    `;

    const { rows } = await query(sql, [status]);
    return rows;
  }

  const sql = `
    SELECT *
    FROM (
      SELECT
        lpa.*,
        p.name AS pet_name,
        p.breed AS pet_breed,
        p.photo_url AS pet_photo_url,
        p.passport_id,
        (
          6371 * acos(
            LEAST(
              1,
              GREATEST(
                -1,
                cos(radians($2)) * cos(radians(lpa.latitude)) * cos(radians(lpa.longitude) - radians($3))
                + sin(radians($2)) * sin(radians(lpa.latitude))
              )
            )
          )
        ) AS distance_km
      FROM lost_pet_alerts lpa
      JOIN pets p ON p.id = lpa.pet_id
      WHERE lpa.status = $1
        AND lpa.latitude IS NOT NULL
        AND lpa.longitude IS NOT NULL
    ) nearby
    WHERE nearby.distance_km <= $4
    ORDER BY nearby.created_at DESC
  `;

  const { rows } = await query(sql, [status, latitude, longitude, radiusKm]);
  return rows;
};

export default {
  createLostAlert,
  getLostAlertById,
  updateLostAlertStatus,
  getLostAlerts,
};
