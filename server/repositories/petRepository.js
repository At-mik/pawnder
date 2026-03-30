import { query } from '../config/db.js';

const createPet = async ({
  ownerId,
  passportId,
  countryCode,
  name,
  breed,
  age,
  gender,
  bio,
  photoUrl,
  photoUrls,
  latitude,
  longitude,
  weightKg,
  furColor,
  eyeColor,
  temperament,
  favoriteActivities,
  personalityTags,
  mood,
  ageStage,
  avatarUrl,
}) => {
  const sql = `
    INSERT INTO pets (
      owner_id,
      passport_id,
      country_code,
      name,
      breed,
      age,
      gender,
      bio,
      photo_url,
      photo_urls,
      latitude,
      longitude,
      weight_kg,
      fur_color,
      eye_color,
      temperament,
      favorite_activities,
      personality_tags,
      mood,
      age_stage,
      avatar_url,
      last_fed_at
    )
    VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6,
      $7,
      $8,
      $9,
      $10::jsonb,
      $11,
      $12,
      $13,
      $14,
      $15,
      $16,
      $17::jsonb,
      $18::jsonb,
      $19,
      $20,
      $21,
      NOW()
    )
    RETURNING *
  `;

  const { rows } = await query(sql, [
    ownerId,
    passportId,
    countryCode,
    name,
    breed,
    age,
    gender,
    bio,
    photoUrl,
    JSON.stringify(photoUrls || []),
    latitude,
    longitude,
    weightKg,
    furColor,
    eyeColor,
    temperament,
    JSON.stringify(favoriteActivities || []),
    JSON.stringify(personalityTags || []),
    mood,
    ageStage,
    avatarUrl,
  ]);

  return rows[0];
};

const updatePet = async ({ petId, ownerId, fields }) => {
  const entries = Object.entries(fields).filter(([, value]) => value !== undefined);

  if (!entries.length) {
    return null;
  }

  const sets = entries.map(([key], index) => `${key} = $${index + 1}`);
  const values = entries.map(([key, value]) => {
    if (['photo_urls', 'favorite_activities', 'personality_tags'].includes(key)) {
      return JSON.stringify(value || []);
    }

    return value;
  });

  const sql = `
    UPDATE pets
    SET ${sets.join(', ')}
    WHERE id = $${values.length + 1}
      AND owner_id = $${values.length + 2}
    RETURNING *
  `;

  const { rows } = await query(sql, [...values, petId, ownerId]);
  return rows[0] || null;
};

const updatePetLocation = async ({ petId, latitude, longitude }) => {
  const sql = `
    UPDATE pets
    SET latitude = $1,
        longitude = $2,
        last_walk_at = NOW(),
        mood = 'Energetic'
    WHERE id = $3
    RETURNING *
  `;

  const { rows } = await query(sql, [latitude, longitude, petId]);
  return rows[0] || null;
};

const updateWalkMode = async ({ petId, ownerId, active }) => {
  const sql = `
    UPDATE pets
    SET walk_mode_active = $1,
        mood = CASE WHEN $1 = TRUE THEN 'Energetic' ELSE mood END,
        last_walk_at = CASE WHEN $1 = TRUE THEN NOW() ELSE last_walk_at END
    WHERE id = $2
      AND owner_id = $3
    RETURNING *
  `;

  const { rows } = await query(sql, [active, petId, ownerId]);
  return rows[0] || null;
};

const updatePetMood = async ({ petId, mood }) => {
  const sql = `
    UPDATE pets
    SET mood = $1
    WHERE id = $2
    RETURNING *
  `;

  const { rows } = await query(sql, [mood, petId]);
  return rows[0] || null;
};

const findPetByPassportId = async (passportId) => {
  const sql = `
    SELECT *
    FROM pets
    WHERE passport_id = $1
    LIMIT 1
  `;

  const { rows } = await query(sql, [passportId]);
  return rows[0] || null;
};

const getPetById = async (petId) => {
  const sql = `
    SELECT
      p.*,
      u.id AS owner_id,
      u.name AS owner_name,
      g.verified_status AS guardian_verified_status,
      g.community_reputation AS guardian_reputation,
      g.playdates_count AS guardian_playdates
    FROM pets p
    JOIN users u ON u.id = p.owner_id
    LEFT JOIN guardians g ON g.user_id = p.owner_id
    WHERE p.id = $1
    LIMIT 1
  `;

  const { rows } = await query(sql, [petId]);
  return rows[0] || null;
};

const getPetsByOwnerId = async (ownerId) => {
  const sql = `
    SELECT p.*, g.verified_status AS guardian_verified_status
    FROM pets p
    LEFT JOIN guardians g ON g.user_id = p.owner_id
    WHERE p.owner_id = $1
    ORDER BY p.created_at ASC
  `;

  const { rows } = await query(sql, [ownerId]);
  return rows;
};

const getAllPets = async (ownerId) => {
  const sql = `
    SELECT
      p.*,
      g.verified_status AS guardian_verified_status
    FROM pets p
    LEFT JOIN guardians g ON g.user_id = p.owner_id
    WHERE p.owner_id <> $1
    ORDER BY p.created_at DESC
  `;

  const { rows } = await query(sql, [ownerId]);
  return rows;
};

const getDefaultPetForOwner = async (ownerId) => {
  const sql = `
    SELECT *
    FROM pets
    WHERE owner_id = $1
    ORDER BY created_at ASC
    LIMIT 1
  `;

  const { rows } = await query(sql, [ownerId]);
  return rows[0] || null;
};

const getOwnerPetById = async ({ ownerId, petId }) => {
  const sql = `
    SELECT *
    FROM pets
    WHERE id = $1
      AND owner_id = $2
    LIMIT 1
  `;

  const { rows } = await query(sql, [petId, ownerId]);
  return rows[0] || null;
};

const runDistanceQueryWithFallback = async ({ earthSql, fallbackSql, params }) => {
  try {
    const { rows } = await query(earthSql, params);
    return rows;
  } catch (error) {
    if (error?.code === '42883') {
      const { rows } = await query(fallbackSql, params);
      return rows;
    }

    throw error;
  }
};

const findNearbyPets = async ({ ownerId, latitude, longitude, radiusKm = 5, limit = 60 }) => {
  const earthSql = `
    SELECT *
    FROM (
      SELECT
        p.*,
        g.verified_status AS guardian_verified_status,
        (
          earth_distance(
            ll_to_earth($1, $2),
            ll_to_earth(p.latitude, p.longitude)
          ) / 1000.0
        ) AS distance_km
      FROM pets p
      LEFT JOIN guardians g ON g.user_id = p.owner_id
      WHERE p.owner_id <> $3
        AND p.latitude IS NOT NULL
        AND p.longitude IS NOT NULL
    ) nearby
    WHERE nearby.distance_km <= $4
    ORDER BY nearby.distance_km ASC
    LIMIT $5
  `;

  const fallbackSql = `
    SELECT *
    FROM (
      SELECT
        p.*,
        g.verified_status AS guardian_verified_status,
        (
          6371 * acos(
            LEAST(
              1,
              GREATEST(
                -1,
                cos(radians($1))
                * cos(radians(p.latitude))
                * cos(radians(p.longitude) - radians($2))
                + sin(radians($1)) * sin(radians(p.latitude))
              )
            )
          )
        ) AS distance_km
      FROM pets p
      LEFT JOIN guardians g ON g.user_id = p.owner_id
      WHERE p.owner_id <> $3
        AND p.latitude IS NOT NULL
        AND p.longitude IS NOT NULL
    ) nearby
    WHERE nearby.distance_km <= $4
    ORDER BY nearby.distance_km ASC
    LIMIT $5
  `;

  return runDistanceQueryWithFallback({
    earthSql,
    fallbackSql,
    params: [latitude, longitude, ownerId, radiusKm, limit],
  });
};

const findPetsWithinMeters = async ({ ownerId, latitude, longitude, radiusMeters = 200, limit = 20 }) => {
  const earthSql = `
    SELECT *
    FROM (
      SELECT
        p.*,
        earth_distance(
          ll_to_earth($1, $2),
          ll_to_earth(p.latitude, p.longitude)
        ) AS distance_m
      FROM pets p
      WHERE p.owner_id <> $3
        AND p.latitude IS NOT NULL
        AND p.longitude IS NOT NULL
    ) nearby
    WHERE nearby.distance_m <= $4
    ORDER BY nearby.distance_m ASC
    LIMIT $5
  `;

  const fallbackSql = `
    SELECT *
    FROM (
      SELECT
        p.*,
        (
          6371000 * acos(
            LEAST(
              1,
              GREATEST(
                -1,
                cos(radians($1))
                * cos(radians(p.latitude))
                * cos(radians(p.longitude) - radians($2))
                + sin(radians($1)) * sin(radians(p.latitude))
              )
            )
          )
        ) AS distance_m
      FROM pets p
      WHERE p.owner_id <> $3
        AND p.latitude IS NOT NULL
        AND p.longitude IS NOT NULL
    ) nearby
    WHERE nearby.distance_m <= $4
    ORDER BY nearby.distance_m ASC
    LIMIT $5
  `;

  return runDistanceQueryWithFallback({
    earthSql,
    fallbackSql,
    params: [latitude, longitude, ownerId, radiusMeters, limit],
  });
};

const getCrossedPetsToday = async (petId) => {
  const sql = `
    SELECT
      cp.id AS cross_path_id,
      cp.latitude AS encounter_latitude,
      cp.longitude AS encounter_longitude,
      cp.timestamp AS encountered_at,
      p.id,
      p.name,
      p.breed,
      p.age,
      p.gender,
      p.bio,
      p.photo_url,
      p.photo_urls,
      p.latitude,
      p.longitude,
      p.owner_id,
      p.passport_id,
      p.mood,
      g.verified_status AS guardian_verified_status
    FROM cross_paths cp
    JOIN pets p
      ON p.id = CASE WHEN cp.pet1_id = $1 THEN cp.pet2_id ELSE cp.pet1_id END
    LEFT JOIN guardians g ON g.user_id = p.owner_id
    WHERE (cp.pet1_id = $1 OR cp.pet2_id = $1)
      AND cp.timestamp >= date_trunc('day', NOW())
    ORDER BY cp.timestamp DESC
  `;

  const { rows } = await query(sql, [petId]);
  return rows;
};

const getCrossedPetIdsToday = async (petId) => {
  const sql = `
    SELECT DISTINCT
      CASE WHEN cp.pet1_id = $1 THEN cp.pet2_id ELSE cp.pet1_id END AS pet_id
    FROM cross_paths cp
    WHERE (cp.pet1_id = $1 OR cp.pet2_id = $1)
      AND cp.timestamp >= date_trunc('day', NOW())
  `;

  const { rows } = await query(sql, [petId]);
  return rows.map((row) => Number(row.pet_id));
};

export default {
  createPet,
  updatePet,
  updatePetLocation,
  updateWalkMode,
  updatePetMood,
  findPetByPassportId,
  getPetById,
  getPetsByOwnerId,
  getAllPets,
  getDefaultPetForOwner,
  getOwnerPetById,
  findNearbyPets,
  findPetsWithinMeters,
  getCrossedPetsToday,
  getCrossedPetIdsToday,
};
