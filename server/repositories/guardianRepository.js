import { query } from '../config/db.js';

const SOCIAL_COLUMN_MAP = {
  google: 'google_id',
  facebook: 'facebook_id',
  instagram: 'instagram_handle',
};

const createGuardianForUser = async ({
  userId,
  name,
  email = null,
  age = null,
  city = null,
  profilePhoto = null,
  experienceWithPets = null,
  googleId = null,
  facebookId = null,
  instagramHandle = null,
  verifiedStatus = false,
}) => {
  const sql = `
    INSERT INTO guardians (
      user_id,
      name,
      email,
      age,
      city,
      profile_photo,
      experience_with_pets,
      google_id,
      facebook_id,
      instagram_handle,
      verified_status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `;

  const { rows } = await query(sql, [
    userId,
    name,
    email,
    age,
    city,
    profilePhoto,
    experienceWithPets,
    googleId,
    facebookId,
    instagramHandle,
    verifiedStatus,
  ]);

  return rows[0];
};

const upsertGuardianForUser = async ({
  userId,
  name,
  email = null,
  profilePhoto = null,
  googleId = null,
  facebookId = null,
  instagramHandle = null,
  verifiedStatus = false,
}) => {
  const sql = `
    INSERT INTO guardians (
      user_id,
      name,
      email,
      profile_photo,
      google_id,
      facebook_id,
      instagram_handle,
      verified_status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (user_id)
    DO UPDATE SET
      name = COALESCE(EXCLUDED.name, guardians.name),
      email = COALESCE(EXCLUDED.email, guardians.email),
      profile_photo = COALESCE(EXCLUDED.profile_photo, guardians.profile_photo),
      google_id = COALESCE(EXCLUDED.google_id, guardians.google_id),
      facebook_id = COALESCE(EXCLUDED.facebook_id, guardians.facebook_id),
      instagram_handle = COALESCE(EXCLUDED.instagram_handle, guardians.instagram_handle),
      verified_status = COALESCE(EXCLUDED.verified_status, guardians.verified_status)
    RETURNING *
  `;

  const { rows } = await query(sql, [
    userId,
    name,
    email,
    profilePhoto,
    googleId,
    facebookId,
    instagramHandle,
    verifiedStatus,
  ]);

  return rows[0] || null;
};

const getGuardianByUserId = async (userId) => {
  const sql = `
    SELECT *
    FROM guardians
    WHERE user_id = $1
    LIMIT 1
  `;

  const { rows } = await query(sql, [userId]);
  return rows[0] || null;
};

const getGuardianBySocialId = async ({ provider, socialId }) => {
  const column = SOCIAL_COLUMN_MAP[provider];

  if (!column || !socialId) {
    return null;
  }

  const sql = `
    SELECT g.*, u.id AS user_id, u.name AS user_name, u.email AS user_email, u.created_at AS user_created_at
    FROM guardians g
    JOIN users u ON u.id = g.user_id
    WHERE g.${column} = $1
    LIMIT 1
  `;

  const { rows } = await query(sql, [socialId]);
  return rows[0] || null;
};

const updateGuardianByUserId = async ({ userId, fields }) => {
  const entries = Object.entries(fields).filter(([, value]) => value !== undefined);

  if (!entries.length) {
    return getGuardianByUserId(userId);
  }

  const sets = entries.map(([key], index) => `${key} = $${index + 1}`);
  const values = entries.map(([, value]) => value);

  const sql = `
    UPDATE guardians
    SET ${sets.join(', ')}
    WHERE user_id = $${values.length + 1}
    RETURNING *
  `;

  const { rows } = await query(sql, [...values, userId]);
  return rows[0] || null;
};

const getGuardianPublicByPetId = async (petId) => {
  const sql = `
    SELECT
      g.guardian_id,
      g.verified_status,
      g.community_reputation,
      g.playdates_count
    FROM pets p
    JOIN guardians g ON g.user_id = p.owner_id
    WHERE p.id = $1
    LIMIT 1
  `;

  const { rows } = await query(sql, [petId]);
  return rows[0] || null;
};

const incrementGuardianPlaydates = async ({ userId, count = 1 }) => {
  const sql = `
    UPDATE guardians
    SET playdates_count = playdates_count + $1
    WHERE user_id = $2
    RETURNING *
  `;

  const { rows } = await query(sql, [count, userId]);
  return rows[0] || null;
};

export default {
  createGuardianForUser,
  upsertGuardianForUser,
  getGuardianByUserId,
  getGuardianBySocialId,
  updateGuardianByUserId,
  getGuardianPublicByPetId,
  incrementGuardianPlaydates,
};
