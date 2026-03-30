import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import cloudinary from '../config/cloudinary.js';
import guardianRepository from '../repositories/guardianRepository.js';
import interactionRepository from '../repositories/interactionRepository.js';
import matchRepository from '../repositories/matchRepository.js';
import petActivityRepository from '../repositories/petActivityRepository.js';
import petHealthRepository from '../repositories/petHealthRepository.js';
import petReminderRepository from '../repositories/petReminderRepository.js';
import petRepository from '../repositories/petRepository.js';
import {
  broadcastWalkerStop,
  broadcastWalkerUpdate,
  removeLiveWalker,
  upsertLiveWalker,
} from '../socket/walkPresence.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_PET_UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads', 'pets');

const AHMEDABAD_SPOTS = [
  { name: 'Sabarmati Riverfront Park', latitude: 23.0286, longitude: 72.5762 },
  { name: 'Riverfront Walkway', latitude: 23.0225, longitude: 72.5714 },
  { name: 'Prahlad Nagar Garden', latitude: 23.0114, longitude: 72.5047 },
  { name: 'Parimal Garden', latitude: 23.0258, longitude: 72.5595 },
  { name: 'Kankaria Lake', latitude: 22.9908, longitude: 72.6042 },
  { name: 'Science City Park', latitude: 23.0807, longitude: 72.4925 },
  { name: 'Vastrapur Lake', latitude: 23.0395, longitude: 72.5294 },
  { name: 'Thaltej Park', latitude: 23.0548, longitude: 72.5126 },
];

const buildError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parseNumberOrNull = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const parseArrayValue = (value) => {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);

      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch (error) {
      return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  return [];
};

const canUseCloudinary = () =>
  Boolean(process.env.CLOUDINARY_NAME && process.env.CLOUDINARY_KEY && process.env.CLOUDINARY_SECRET);

const uploadToCloudinary = (fileBuffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'pawnder/pets' },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(result.secure_url);
      },
    );

    stream.end(fileBuffer);
  });

const uploadToLocalStorage = async (file) => {
  await fs.mkdir(LOCAL_PET_UPLOAD_DIR, { recursive: true });

  const extension = path.extname(file.originalname || '') || '.jpg';
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`;
  const outputPath = path.join(LOCAL_PET_UPLOAD_DIR, filename);

  await fs.writeFile(outputPath, file.buffer);

  return `/uploads/pets/${filename}`;
};

const uploadPetPhoto = async (file) => {
  if (canUseCloudinary()) {
    return uploadToCloudinary(file.buffer);
  }

  return uploadToLocalStorage(file);
};

const getUploadedFiles = (files) => {
  if (!files) {
    return [];
  }

  if (Array.isArray(files)) {
    return files;
  }

  return [...(files.photos || []), ...(files.photo || [])];
};

const normalizePhotoUrls = (photoUrls, fallbackPhotoUrl) => {
  if (Array.isArray(photoUrls) && photoUrls.length) {
    return photoUrls;
  }

  if (typeof photoUrls === 'string') {
    try {
      const parsed = JSON.parse(photoUrls);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed;
      }
    } catch (error) {
      return fallbackPhotoUrl ? [fallbackPhotoUrl] : [];
    }
  }

  return fallbackPhotoUrl ? [fallbackPhotoUrl] : [];
};

const deriveAgeStage = (age) => {
  const parsedAge = Number(age);

  if (Number.isNaN(parsedAge)) {
    return 'Young';
  }

  if (parsedAge < 1) {
    return 'Puppy';
  }

  if (parsedAge <= 3) {
    return 'Young';
  }

  if (parsedAge <= 8) {
    return 'Adult';
  }

  return 'Senior';
};

const buildAvatarUrl = ({ breed, ageStage }) => {
  const seed = `${breed || 'dog'}-${ageStage || 'young'}`;
  return `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(seed)}&backgroundColor=1d4ed8,fbbf24`;
};

const normalizePet = (pet) => {
  if (!pet) {
    return pet;
  }

  const photoUrls = normalizePhotoUrls(pet.photo_urls, pet.photo_url);
  const personalityTags = parseArrayValue(pet.personality_tags);
  const favoriteActivities = parseArrayValue(pet.favorite_activities);

  return {
    ...pet,
    photo_urls: photoUrls,
    photo_url: pet.photo_url || photoUrls[0] || null,
    personality_tags: personalityTags,
    favorite_activities: favoriteActivities,
    guardian: {
      verified: Boolean(pet.guardian_verified_status),
      label: pet.guardian_verified_status ? 'Verified' : 'Community',
      reputation: pet.guardian_reputation || 0,
      playdates_count: pet.guardian_playdates || 0,
    },
  };
};

const isOlderThanHours = (timestamp, hours) => {
  if (!timestamp) {
    return true;
  }

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return true;
  }

  const ageMs = Date.now() - date.getTime();
  return ageMs > hours * 60 * 60 * 1000;
};

const deriveMood = (pet, overdueFeedingCount = 0) => {
  if (pet.walk_mode_active) {
    return 'Energetic';
  }

  if (!isOlderThanHours(pet.last_playdate_at, 8)) {
    return 'Happy';
  }

  if (overdueFeedingCount > 0 || isOlderThanHours(pet.last_fed_at, 6)) {
    return 'Hungry';
  }

  if (!isOlderThanHours(pet.last_walk_at, 4)) {
    return 'Energetic';
  }

  if (isOlderThanHours(pet.last_walk_at, 24)) {
    return 'Sleepy';
  }

  return 'Calm';
};

const applyMoodRules = async (pet) => {
  const overdueFeedingCount = await petReminderRepository.countOverdueHungryReminders(pet.id);
  const nextMood = deriveMood(pet, overdueFeedingCount);

  if (pet.mood === nextMood) {
    return normalizePet(pet);
  }

  const updated = await petRepository.updatePetMood({
    petId: pet.id,
    mood: nextMood,
  });

  return normalizePet(updated || { ...pet, mood: nextMood });
};

const resolveNearestAhmedabadSpot = (latitude, longitude) => {
  if (latitude === null || longitude === null) {
    return 'Ahmedabad';
  }

  let nearestSpot = AHMEDABAD_SPOTS[0];
  let nearestDistance = Number.POSITIVE_INFINITY;

  const haversine = (lat1, lon1, lat2, lon2) => {
    const toRadians = (value) => (value * Math.PI) / 180;
    const earthRadiusMeters = 6371000;
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusMeters * c;
  };

  AHMEDABAD_SPOTS.forEach((spot) => {
    const distance = haversine(latitude, longitude, spot.latitude, spot.longitude);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestSpot = spot;
    }
  });

  return nearestSpot.name;
};

const generatePassportId = async (countryCode = 'IND') => {
  let attempts = 0;

  while (attempts < 40) {
    attempts += 1;
    const randomNumber = Math.floor(10000 + Math.random() * 89999);
    const passportId = `PW-${countryCode.toUpperCase()}-${randomNumber}`;

    const existing = await petRepository.findPetByPassportId(passportId);
    if (!existing) {
      return passportId;
    }
  }

  throw buildError(500, 'Unable to generate unique passport id.');
};

const resolveActorPet = async ({ userId, actorPetId }) => {
  if (actorPetId) {
    const actorPet = await petRepository.getOwnerPetById({
      ownerId: userId,
      petId: Number(actorPetId),
    });

    if (!actorPet) {
      throw buildError(404, 'Active pet not found for this account.');
    }

    return actorPet;
  }

  const defaultPet = await petRepository.getDefaultPetForOwner(userId);

  if (!defaultPet) {
    throw buildError(400, 'Create your pet profile first.');
  }

  return defaultPet;
};

const createPet = async ({ userId, payload, files }) => {
  const { name, breed, age, gender, bio, latitude, longitude } = payload;

  if (!name || !breed || age === undefined || !gender) {
    throw buildError(400, 'name, breed, age, and gender are required.');
  }

  const uploadedFiles = getUploadedFiles(files);
  const photoUrls = [];

  for (const file of uploadedFiles) {
    const uploadedUrl = await uploadPetPhoto(file);
    photoUrls.push(uploadedUrl);
  }

  const ageStage = deriveAgeStage(age);
  const passportId = await generatePassportId(payload.country_code || 'IND');

  const pet = await petRepository.createPet({
    ownerId: userId,
    passportId,
    countryCode: (payload.country_code || 'IND').toUpperCase(),
    name: String(name).trim(),
    breed: String(breed).trim(),
    age: Number(age),
    gender: String(gender).trim(),
    bio: bio ? String(bio).trim() : null,
    photoUrl: photoUrls[0] || null,
    photoUrls,
    latitude: parseNumberOrNull(latitude),
    longitude: parseNumberOrNull(longitude),
    weightKg: parseNumberOrNull(payload.weight_kg || payload.weight),
    furColor: payload.fur_color ? String(payload.fur_color).trim() : null,
    eyeColor: payload.eye_color ? String(payload.eye_color).trim() : null,
    temperament: payload.temperament ? String(payload.temperament).trim() : null,
    favoriteActivities: parseArrayValue(payload.favorite_activities),
    personalityTags: parseArrayValue(payload.personality_tags),
    mood: payload.mood ? String(payload.mood).trim() : 'Happy',
    ageStage,
    avatarUrl: payload.avatar_url || buildAvatarUrl({ breed, ageStage }),
  });

  await petActivityRepository.createActivity({
    petId: pet.id,
    activityType: 'PROFILE_CREATED',
    description: `${pet.name} joined Pawnder and received passport ${pet.passport_id}.`,
    metadata: { passport_id: pet.passport_id },
  });

  await petHealthRepository.upsertHealthRecord({
    petId: pet.id,
    vaccinationStatus: payload.vaccination_status || 'Not updated',
    lastVetVisit: payload.last_vet_visit || null,
    weightKg: parseNumberOrNull(payload.weight_kg || payload.weight),
    allergies: payload.allergies || null,
    specialNotes: payload.special_notes || null,
  });

  await petReminderRepository.createReminder({
    petId: pet.id,
    reminderType: 'Feeding',
    message: `${pet.name} is hungry - dinner time.`,
    reminderTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
  });

  return normalizePet(pet);
};

const updatePet = async ({ userId, petId, payload, files }) => {
  const existingPet = await petRepository.getOwnerPetById({ ownerId: userId, petId });

  if (!existingPet) {
    throw buildError(404, 'Pet not found for this user.');
  }

  const uploadedFiles = getUploadedFiles(files);
  const uploadedPhotoUrls = [];

  for (const file of uploadedFiles) {
    const uploadedUrl = await uploadPetPhoto(file);
    uploadedPhotoUrls.push(uploadedUrl);
  }

  const nextAge = payload.age !== undefined ? Number(payload.age) : existingPet.age;
  const ageStage = deriveAgeStage(nextAge);

  const fields = {
    name: payload.name ? String(payload.name).trim() : undefined,
    breed: payload.breed ? String(payload.breed).trim() : undefined,
    age: payload.age !== undefined ? Number(payload.age) : undefined,
    gender: payload.gender ? String(payload.gender).trim() : undefined,
    bio: payload.bio !== undefined ? String(payload.bio).trim() : undefined,
    latitude: payload.latitude !== undefined ? parseNumberOrNull(payload.latitude) : undefined,
    longitude: payload.longitude !== undefined ? parseNumberOrNull(payload.longitude) : undefined,
    photo_url: uploadedPhotoUrls.length ? uploadedPhotoUrls[0] : undefined,
    photo_urls: uploadedPhotoUrls.length ? uploadedPhotoUrls : undefined,
    weight_kg:
      payload.weight_kg !== undefined || payload.weight !== undefined
        ? parseNumberOrNull(payload.weight_kg || payload.weight)
        : undefined,
    fur_color: payload.fur_color !== undefined ? String(payload.fur_color).trim() : undefined,
    eye_color: payload.eye_color !== undefined ? String(payload.eye_color).trim() : undefined,
    temperament: payload.temperament !== undefined ? String(payload.temperament).trim() : undefined,
    favorite_activities:
      payload.favorite_activities !== undefined ? parseArrayValue(payload.favorite_activities) : undefined,
    personality_tags:
      payload.personality_tags !== undefined ? parseArrayValue(payload.personality_tags) : undefined,
    mood: payload.mood !== undefined ? String(payload.mood).trim() : undefined,
    age_stage: ageStage,
    avatar_url:
      payload.avatar_url !== undefined
        ? String(payload.avatar_url).trim()
        : buildAvatarUrl({
            breed: payload.breed || existingPet.breed,
            ageStage,
          }),
  };

  const updatedPet = await petRepository.updatePet({ petId, ownerId: userId, fields });

  if (!updatedPet) {
    return normalizePet(existingPet);
  }

  await petActivityRepository.createActivity({
    petId: updatedPet.id,
    activityType: 'PROFILE_UPDATED',
    description: `${updatedPet.name}'s passport profile was updated.`,
  });

  return normalizePet(updatedPet);
};

const getMyPets = async (userId) => {
  const pets = await petRepository.getPetsByOwnerId(userId);
  const normalized = [];

  for (const pet of pets) {
    normalized.push(await applyMoodRules(pet));
  }

  return normalized;
};

const getAllPets = async (userId) => {
  const pets = await petRepository.getAllPets(userId);
  return pets.map(normalizePet);
};

const getPetById = async (petId) => {
  const pet = await petRepository.getPetById(petId);

  if (!pet) {
    throw buildError(404, 'Pet not found.');
  }

  return applyMoodRules(pet);
};

const getPetPassport = async ({ userId, petId }) => {
  const pet = await petRepository.getPetById(petId);

  if (!pet) {
    throw buildError(404, 'Pet not found.');
  }

  const guardianPublic = await guardianRepository.getGuardianPublicByPetId(petId);

  return {
    passport: {
      passport_id: pet.passport_id,
      name: pet.name,
      breed: pet.breed,
      age: pet.age,
      gender: pet.gender,
      city: guardianPublic?.city || 'Ahmedabad',
      country_code: pet.country_code,
      guardian_label: guardianPublic?.verified_status ? 'Verified' : 'Community',
    },
    pet: normalizePet(pet),
    guardian_public: {
      verified: Boolean(guardianPublic?.verified_status),
      community_reputation: guardianPublic?.community_reputation || 0,
      playdates_count: guardianPublic?.playdates_count || 0,
    },
  };
};

const getNearbyPets = async ({ userId, latitude, longitude, radiusKm }) => {
  const parsedLatitude = Number(latitude);
  const parsedLongitude = Number(longitude);

  if (Number.isNaN(parsedLatitude) || Number.isNaN(parsedLongitude)) {
    throw buildError(400, 'latitude and longitude query params are required.');
  }

  const parsedRadius = radiusKm ? Number(radiusKm) : 5;

  const pets = await petRepository.findNearbyPets({
    ownerId: userId,
    latitude: parsedLatitude,
    longitude: parsedLongitude,
    radiusKm: Number.isNaN(parsedRadius) ? 5 : parsedRadius,
  });

  return pets.map(normalizePet);
};

const getCrossedPets = async ({ userId, queryParams }) => {
  const actorPetId = queryParams.actorPetId || queryParams.actor_pet_id;
  const actorPet = await resolveActorPet({ userId, actorPetId });
  const crossedRows = await petRepository.getCrossedPetsToday(actorPet.id);

  const uniqueCrossedByPet = new Map();

  crossedRows.forEach((row) => {
    const existing = uniqueCrossedByPet.get(row.id);

    if (!existing || new Date(row.encountered_at).getTime() > new Date(existing.encountered_at).getTime()) {
      uniqueCrossedByPet.set(row.id, row);
    }
  });

  const feed = Array.from(uniqueCrossedByPet.values())
    .map((row) => ({
      pet: normalizePet(row),
      cross_path_id: row.cross_path_id,
      encounter: {
        latitude: row.encounter_latitude,
        longitude: row.encounter_longitude,
        name: resolveNearestAhmedabadSpot(row.encounter_latitude, row.encounter_longitude),
        timestamp: row.encountered_at,
      },
      distance_m: queryParams.latitude && queryParams.longitude
        ? Math.round(
            1000 *
              Number(
                Math.abs((Number(row.encounter_latitude) - Number(queryParams.latitude)) * 111)
                + Math.abs((Number(row.encounter_longitude) - Number(queryParams.longitude)) * 101),
              ),
          )
        : null,
    }))
    .sort((a, b) => new Date(b.encounter.timestamp).getTime() - new Date(a.encounter.timestamp).getTime());

  return {
    actor_pet: normalizePet(actorPet),
    feed,
  };
};

const getMapPets = async ({ userId, queryParams }) => {
  const actorPetId = queryParams.actorPetId || queryParams.actor_pet_id;
  const actorPet = await resolveActorPet({ userId, actorPetId });

  const centerLatitude = parseNumberOrNull(queryParams.latitude) ?? parseNumberOrNull(actorPet.latitude);
  const centerLongitude = parseNumberOrNull(queryParams.longitude) ?? parseNumberOrNull(actorPet.longitude);

  if (centerLatitude === null || centerLongitude === null) {
    throw buildError(400, 'latitude and longitude are required for map discovery.');
  }

  const radiusKm = Number(queryParams.radius_km || queryParams.radiusKm || 5);
  const nearbyPets = await petRepository.findNearbyPets({
    ownerId: userId,
    latitude: centerLatitude,
    longitude: centerLongitude,
    radiusKm: Number.isNaN(radiusKm) ? 5 : radiusKm,
  });

  const crossedTodayRows = await petRepository.getCrossedPetsToday(actorPet.id);
  const crossedByPetId = new Map();

  crossedTodayRows.forEach((row) => {
    const existing = crossedByPetId.get(row.id);

    if (!existing || new Date(row.encountered_at).getTime() > new Date(existing.encountered_at).getTime()) {
      crossedByPetId.set(row.id, row);
    }
  });

  const mappedPets = new Map();

  nearbyPets.forEach((pet) => {
    mappedPets.set(pet.id, {
      ...normalizePet(pet),
      marker_type: crossedByPetId.has(pet.id) ? 'crossed' : 'nearby',
      encounter: crossedByPetId.has(pet.id)
        ? {
            latitude: crossedByPetId.get(pet.id).encounter_latitude,
            longitude: crossedByPetId.get(pet.id).encounter_longitude,
            name: resolveNearestAhmedabadSpot(
              crossedByPetId.get(pet.id).encounter_latitude,
              crossedByPetId.get(pet.id).encounter_longitude,
            ),
            timestamp: crossedByPetId.get(pet.id).encountered_at,
          }
        : null,
      distance_km: Number(pet.distance_km),
    });
  });

  crossedByPetId.forEach((row, petId) => {
    if (mappedPets.has(petId)) {
      return;
    }

    mappedPets.set(petId, {
      ...normalizePet(row),
      marker_type: 'crossed',
      encounter: {
        latitude: row.encounter_latitude,
        longitude: row.encounter_longitude,
        name: resolveNearestAhmedabadSpot(row.encounter_latitude, row.encounter_longitude),
        timestamp: row.encountered_at,
      },
      distance_km: null,
    });
  });

  const pets = Array.from(mappedPets.values()).sort((a, b) => {
    if (a.marker_type !== b.marker_type) {
      return a.marker_type === 'crossed' ? -1 : 1;
    }

    return Number(a.distance_km || 9999) - Number(b.distance_km || 9999);
  });

  return {
    center: {
      latitude: centerLatitude,
      longitude: centerLongitude,
    },
    actor_pet: normalizePet(actorPet),
    pets,
  };
};

const setWalkMode = async ({ userId, petId, payload }) => {
  const active = Boolean(payload.active);

  const updated = await petRepository.updateWalkMode({
    petId,
    ownerId: userId,
    active,
  });

  if (!updated) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  await petActivityRepository.createActivity({
    petId: updated.id,
    activityType: active ? 'WALK_STARTED' : 'WALK_ENDED',
    description: active
      ? `${updated.name} started walk mode.`
      : `${updated.name} ended walk mode.`,
  });

  if (!active) {
    removeLiveWalker(updated.id);
    broadcastWalkerStop(updated.id);
  } else if (updated.latitude !== null && updated.longitude !== null) {
    const liveWalker = upsertLiveWalker({
      pet_id: updated.id,
      owner_id: userId,
      name: updated.name,
      breed: updated.breed,
      avatar_url: updated.avatar_url,
      photo_url: updated.photo_url,
      mood: updated.mood || 'Energetic',
      latitude: updated.latitude,
      longitude: updated.longitude,
      updated_at: new Date().toISOString(),
    });

    if (liveWalker) {
      broadcastWalkerUpdate(liveWalker);
    }
  }

  return normalizePet(updated);
};

const createReminder = async ({ userId, petId, payload }) => {
  const ownerPet = await petRepository.getOwnerPetById({ ownerId: userId, petId });
  if (!ownerPet) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  const reminderType = String(payload.reminder_type || payload.reminderType || '').trim();
  const message = String(payload.message || '').trim();
  const reminderTime = payload.reminder_time || payload.reminderTime;

  if (!reminderType || !message || !reminderTime) {
    throw buildError(400, 'reminder_type, message, and reminder_time are required.');
  }

  return petReminderRepository.createReminder({
    petId,
    reminderType,
    message,
    reminderTime,
  });
};

const getReminders = async ({ userId, petId, queryParams }) => {
  const ownerPet = await petRepository.getOwnerPetById({ ownerId: userId, petId });
  if (!ownerPet) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  const includeDone = queryParams.include_done === 'true';
  return petReminderRepository.getRemindersByPetId(petId, includeDone);
};

const updateReminderStatus = async ({ userId, petId, reminderId, payload }) => {
  const ownerPet = await petRepository.getOwnerPetById({ ownerId: userId, petId });
  if (!ownerPet) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  const status = String(payload.status || '').toUpperCase();
  if (!['PENDING', 'DONE'].includes(status)) {
    throw buildError(400, 'status must be PENDING or DONE.');
  }

  const reminder = await petReminderRepository.updateReminderStatus({ reminderId, petId, status });
  if (!reminder) {
    throw buildError(404, 'Reminder not found for this pet.');
  }

  return reminder;
};

const getTimeline = async ({ userId, petId }) => {
  const ownerPet = await petRepository.getOwnerPetById({ ownerId: userId, petId });
  if (!ownerPet) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  return petActivityRepository.getTimelineByPetId(petId, 40);
};

const getHealthRecord = async ({ userId, petId }) => {
  const ownerPet = await petRepository.getOwnerPetById({ ownerId: userId, petId });
  if (!ownerPet) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  return (
    (await petHealthRepository.getHealthRecordByPetId(petId)) || {
      pet_id: petId,
      vaccination_status: 'Not updated',
      last_vet_visit: null,
      weight_kg: ownerPet.weight_kg,
      allergies: null,
      special_notes: null,
    }
  );
};

const upsertHealthRecord = async ({ userId, petId, payload }) => {
  const ownerPet = await petRepository.getOwnerPetById({ ownerId: userId, petId });
  if (!ownerPet) {
    throw buildError(404, 'Pet not found for this guardian.');
  }

  const updated = await petHealthRepository.upsertHealthRecord({
    petId,
    vaccinationStatus: payload.vaccination_status || payload.vaccinationStatus || null,
    lastVetVisit: payload.last_vet_visit || payload.lastVetVisit || null,
    weightKg: parseNumberOrNull(payload.weight_kg || payload.weight),
    allergies: payload.allergies || null,
    specialNotes: payload.special_notes || payload.specialNotes || null,
  });

  await petActivityRepository.createActivity({
    petId,
    activityType: 'HEALTH_UPDATED',
    description: `${ownerPet.name}'s health passport was updated.`,
  });

  return updated;
};

const interactWithPet = async ({ userId, payload }) => {
  const targetPetIdRaw = payload.targetPetId ?? payload.target_pet_id;
  const interactionTypeRaw = payload.interactionType ?? payload.interaction_type;
  const actorPetIdRaw = payload.actorPetId ?? payload.actor_pet_id;

  const interactionType = String(interactionTypeRaw || '').toUpperCase();
  const targetPetId = Number(targetPetIdRaw);
  const actorPetId = actorPetIdRaw !== undefined ? Number(actorPetIdRaw) : null;

  if (!targetPetId || !['LIKE', 'PASS'].includes(interactionType)) {
    throw buildError(400, 'targetPetId and interactionType (LIKE|PASS) are required.');
  }

  const actorPet = actorPetId
    ? await petRepository.getOwnerPetById({ ownerId: userId, petId: actorPetId })
    : await petRepository.getDefaultPetForOwner(userId);

  if (!actorPet) {
    throw buildError(400, 'No actor pet found. Create a pet or provide actorPetId.');
  }

  const targetPet = await petRepository.getPetById(targetPetId);
  if (!targetPet) {
    throw buildError(404, 'Target pet not found.');
  }

  if (Number(targetPet.owner_id) === Number(userId)) {
    throw buildError(400, 'Cannot interact with your own pet.');
  }

  await interactionRepository.upsertInteraction({
    actorPetId: actorPet.id,
    targetPetId,
    interactionType,
  });

  await petActivityRepository.createActivity({
    petId: actorPet.id,
    activityType: `SWIPE_${interactionType}`,
    description: `${actorPet.name} ${interactionType === 'LIKE' ? 'liked' : 'passed'} ${targetPet.name}.`,
    metadata: { target_pet_id: targetPet.id },
  });

  if (interactionType === 'PASS') {
    return {
      matched: false,
      actorPetId: actorPet.id,
      targetPetId,
      interactionType,
    };
  }

  const hasMutualLike = await interactionRepository.hasLike({
    actorPetId: targetPetId,
    targetPetId: actorPet.id,
  });

  if (!hasMutualLike) {
    return {
      matched: false,
      actorPetId: actorPet.id,
      targetPetId,
      interactionType,
    };
  }

  const match = await matchRepository.createMatchIfNotExists(actorPet.id, targetPetId);

  await guardianRepository.incrementGuardianPlaydates({ userId, count: 1 });
  if (targetPet.owner_id) {
    await guardianRepository.incrementGuardianPlaydates({
      userId: Number(targetPet.owner_id),
      count: 1,
    });
  }

  await petRepository.updatePet({
    petId: actorPet.id,
    ownerId: userId,
    fields: {
      last_playdate_at: new Date().toISOString(),
      mood: 'Happy',
    },
  });

  await petActivityRepository.createActivity({
    petId: actorPet.id,
    activityType: 'PLAYDATE_MATCH',
    description: `${actorPet.name} matched with ${targetPet.name}.`,
    metadata: { match_id: match?.id || null, target_pet_id: targetPet.id },
  });

  return {
    matched: true,
    actorPetId: actorPet.id,
    targetPetId,
    interactionType,
    match,
    matchMoment: {
      actorPetName: actorPet.name,
      targetPetName: targetPet.name,
      message: `${actorPet.name} and ${targetPet.name} want to meet.`,
    },
  };
};

export default {
  createPet,
  updatePet,
  getMyPets,
  getAllPets,
  getPetById,
  getPetPassport,
  getNearbyPets,
  getCrossedPets,
  getMapPets,
  setWalkMode,
  createReminder,
  getReminders,
  updateReminderStatus,
  getTimeline,
  getHealthRecord,
  upsertHealthRecord,
  interactWithPet,
  normalizePet,
};
