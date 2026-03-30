import authRepository from '../repositories/authRepository.js';
import guardianRepository from '../repositories/guardianRepository.js';

const buildError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const normalizeGuardian = (guardian) => {
  if (!guardian) {
    return null;
  }

  return {
    guardian_id: guardian.guardian_id,
    user_id: guardian.user_id,
    name: guardian.name,
    email: guardian.email,
    age: guardian.age,
    city: guardian.city,
    profile_photo: guardian.profile_photo,
    experience_with_pets: guardian.experience_with_pets,
    google_id: guardian.google_id,
    facebook_id: guardian.facebook_id,
    instagram_handle: guardian.instagram_handle,
    verified_status: guardian.verified_status,
    playdates_count: guardian.playdates_count,
    community_reputation: guardian.community_reputation,
    created_at: guardian.created_at,
  };
};

const getGuardianProfile = async (userId) => {
  const guardian = await guardianRepository.getGuardianByUserId(userId);

  if (!guardian) {
    throw buildError(404, 'Guardian profile not found.');
  }

  return normalizeGuardian(guardian);
};

const updateGuardianProfile = async ({ userId, payload }) => {
  const normalizedName = payload.name !== undefined ? String(payload.name).trim() : undefined;
  const normalizedEmail =
    payload.email !== undefined ? String(payload.email).trim().toLowerCase() : undefined;

  const fields = {
    name: normalizedName,
    email: normalizedEmail,
    age: payload.age !== undefined ? Number(payload.age) : undefined,
    city: payload.city !== undefined ? String(payload.city).trim() : undefined,
    profile_photo:
      payload.profile_photo !== undefined ? String(payload.profile_photo).trim() : undefined,
    experience_with_pets:
      payload.experience_with_pets !== undefined
        ? String(payload.experience_with_pets).trim()
        : undefined,
    google_id: payload.google_id !== undefined ? String(payload.google_id).trim() : undefined,
    facebook_id: payload.facebook_id !== undefined ? String(payload.facebook_id).trim() : undefined,
    instagram_handle:
      payload.instagram_handle !== undefined ? String(payload.instagram_handle).trim() : undefined,
    verified_status:
      payload.verified_status !== undefined ? Boolean(payload.verified_status) : undefined,
  };

  const updated = await guardianRepository.updateGuardianByUserId({ userId, fields });

  if (!updated) {
    throw buildError(404, 'Guardian profile not found.');
  }

  if (normalizedName !== undefined || normalizedEmail !== undefined) {
    await authRepository.updateUserById({
      userId,
      fields: {
        name: normalizedName,
        email: normalizedEmail,
      },
    });
  }

  return normalizeGuardian(updated);
};

export default {
  getGuardianProfile,
  updateGuardianProfile,
  normalizeGuardian,
};
