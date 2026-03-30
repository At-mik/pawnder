import crossPathRepository from '../repositories/crossPathRepository.js';
import petActivityRepository from '../repositories/petActivityRepository.js';
import petRepository from '../repositories/petRepository.js';
import {
  broadcastWalkerUpdate,
  getNearbyWalkers,
  upsertLiveWalker,
} from '../socket/walkPresence.js';

const buildError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parseNumber = (value) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const processLocationUpdate = async ({
  userId,
  payload,
  emitLivePresence = false,
}) => {
  const latitude = parseNumber(payload.latitude);
  const longitude = parseNumber(payload.longitude);
  const actorPetId = payload.actorPetId || payload.actor_pet_id;

  if (latitude === null || longitude === null) {
    throw buildError(400, 'latitude and longitude are required.');
  }

  const actorPet = actorPetId
    ? await petRepository.getOwnerPetById({ ownerId: userId, petId: Number(actorPetId) })
    : await petRepository.getDefaultPetForOwner(userId);

  if (!actorPet) {
    throw buildError(400, 'No active pet found for this user.');
  }

  await petRepository.updatePetLocation({
    petId: actorPet.id,
    latitude,
    longitude,
  });

  await petActivityRepository.createActivity({
    petId: actorPet.id,
    activityType: 'WALK_PING',
    description: `${actorPet.name} updated walk location.`,
    metadata: { latitude, longitude },
  });

  const nearbyPets = await petRepository.findPetsWithinMeters({
    ownerId: userId,
    latitude,
    longitude,
    radiusMeters: 200,
  });

  const createdCrossPaths = [];

  for (const nearbyPet of nearbyPets) {
    const existingRecent = await crossPathRepository.findRecentCrossPath({
      petA: actorPet.id,
      petB: nearbyPet.id,
      minutes: 30,
    });

    if (existingRecent) {
      continue;
    }

    const crossPath = await crossPathRepository.createCrossPath({
      petA: actorPet.id,
      petB: nearbyPet.id,
      latitude,
      longitude,
    });

    createdCrossPaths.push({
      ...crossPath,
      crossed_pet: {
        id: nearbyPet.id,
        name: nearbyPet.name,
        breed: nearbyPet.breed,
        photo_url: nearbyPet.photo_url,
        photo_urls: nearbyPet.photo_urls,
        distance_m: nearbyPet.distance_m,
      },
    });

    await petActivityRepository.createActivity({
      petId: actorPet.id,
      activityType: 'CROSS_PATH',
      description: `${actorPet.name} crossed paths with ${nearbyPet.name}.`,
      metadata: { target_pet_id: nearbyPet.id, distance_m: nearbyPet.distance_m },
    });
  }

  let livePresence = null;

  if (emitLivePresence) {
    const actorPetForBroadcast = (await petRepository.getPetById(actorPet.id)) || actorPet;

    const liveWalker = upsertLiveWalker({
      pet_id: actorPet.id,
      owner_id: userId,
      name: actorPetForBroadcast.name,
      breed: actorPetForBroadcast.breed,
      avatar_url: actorPetForBroadcast.avatar_url,
      photo_url: actorPetForBroadcast.photo_url,
      mood: actorPetForBroadcast.mood || 'Energetic',
      latitude,
      longitude,
      updated_at: new Date().toISOString(),
    });

    if (liveWalker) {
      broadcastWalkerUpdate(liveWalker);

      const radiusMeters = parseNumber(payload.radiusMeters || payload.radius_meters) || 5000;
      const nearbyLiveWalkers = getNearbyWalkers({
        latitude,
        longitude,
        radiusMeters,
        excludePetId: actorPet.id,
      });

      livePresence = {
        walker: liveWalker,
        nearby_count: nearbyLiveWalkers.length,
        nearby_walkers: nearbyLiveWalkers,
      };
    }
  }

  return {
    actor_pet_id: actorPet.id,
    ping: { latitude, longitude, timestamp: new Date().toISOString() },
    created_cross_paths: createdCrossPaths,
    nearby_count: nearbyPets.length,
    ...(livePresence ? { live_presence: livePresence } : {}),
  };
};

const pingLocation = async ({ userId, payload }) =>
  processLocationUpdate({
    userId,
    payload,
    emitLivePresence: false,
  });

const updateLocation = async ({ userId, payload }) =>
  processLocationUpdate({
    userId,
    payload,
    emitLivePresence: true,
  });

export default {
  pingLocation,
  updateLocation,
};
