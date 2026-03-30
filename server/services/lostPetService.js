import guardianRepository from '../repositories/guardianRepository.js';
import lostPetRepository from '../repositories/lostPetRepository.js';
import petRepository from '../repositories/petRepository.js';

const buildError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parseNumber = (value) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const createLostPetAlert = async ({ userId, payload }) => {
  const petId = Number(payload.petId || payload.pet_id);

  if (!petId) {
    throw buildError(400, 'petId is required.');
  }

  const pet = await petRepository.getOwnerPetById({ ownerId: userId, petId });
  if (!pet) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  const guardian = await guardianRepository.getGuardianByUserId(userId);

  const message = String(payload.message || `Lost Dog alert for ${pet.name}`).trim();
  const lastSeenLocation = payload.last_seen_location || payload.lastSeenLocation || null;
  const latitude = parseNumber(payload.latitude);
  const longitude = parseNumber(payload.longitude);

  await petRepository.updatePet({
    petId,
    ownerId: userId,
    fields: {
      lost_status: true,
      lost_last_seen_text: lastSeenLocation,
      lost_last_seen_latitude: latitude,
      lost_last_seen_longitude: longitude,
      lost_last_seen_at: new Date().toISOString(),
    },
  });

  return lostPetRepository.createLostAlert({
    petId,
    reporterGuardianId: guardian?.guardian_id || null,
    message,
    lastSeenLocation,
    latitude,
    longitude,
  });
};

const updateLostAlertStatus = async ({ userId, alertId, payload }) => {
  const status = String(payload.status || '').toUpperCase();

  if (!['ACTIVE', 'RESOLVED'].includes(status)) {
    throw buildError(400, 'status must be ACTIVE or RESOLVED.');
  }

  const existingAlert = await lostPetRepository.getLostAlertById(alertId);
  if (!existingAlert) {
    throw buildError(404, 'Lost alert not found.');
  }

  const canManageAlert =
    Number(existingAlert.owner_id) === Number(userId)
    || Number(existingAlert.reporter_user_id) === Number(userId);

  if (!canManageAlert) {
    throw buildError(403, 'Only the reporting guardian can update this alert.');
  }

  const updated = await lostPetRepository.updateLostAlertStatus({ alertId, status });

  if (!updated) {
    throw buildError(404, 'Lost alert not found.');
  }

  if (status === 'RESOLVED') {
    const pet = await petRepository.getPetById(updated.pet_id);

    if (pet && Number(pet.owner_id) === Number(userId)) {
      await petRepository.updatePet({
        petId: pet.id,
        ownerId: userId,
        fields: {
          lost_status: false,
        },
      });
    }
  }

  return updated;
};

const getLostPetAlerts = async ({ queryParams }) => {
  const status = String(queryParams.status || 'ACTIVE').toUpperCase();
  const latitude = parseNumber(queryParams.latitude);
  const longitude = parseNumber(queryParams.longitude);
  const radiusKm = parseNumber(queryParams.radius_km) || 10;

  return lostPetRepository.getLostAlerts({
    status,
    latitude,
    longitude,
    radiusKm,
  });
};

export default {
  createLostPetAlert,
  updateLostAlertStatus,
  getLostPetAlerts,
};
