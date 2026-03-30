import asyncHandler from '../middleware/asyncHandler.js';
import petService from '../services/petService.js';

const createPet = asyncHandler(async (req, res) => {
  const pet = await petService.createPet({
    userId: req.user.id,
    payload: req.body,
    files: req.files,
  });

  res.status(201).json({ pet });
});

const updatePet = asyncHandler(async (req, res) => {
  const pet = await petService.updatePet({
    userId: req.user.id,
    petId: Number(req.params.id),
    payload: req.body,
    files: req.files,
  });

  res.status(200).json({ pet });
});

const getMyPets = asyncHandler(async (req, res) => {
  const pets = await petService.getMyPets(req.user.id);
  res.status(200).json({ pets });
});

const getAllPets = asyncHandler(async (req, res) => {
  const pets = await petService.getAllPets(req.user.id);
  res.status(200).json({ pets });
});

const getPetById = asyncHandler(async (req, res) => {
  const pet = await petService.getPetById(Number(req.params.id));
  res.status(200).json({ pet });
});

const getPetPassport = asyncHandler(async (req, res) => {
  const passport = await petService.getPetPassport({
    userId: req.user.id,
    petId: Number(req.params.id),
  });

  res.status(200).json(passport);
});

const getNearbyPets = asyncHandler(async (req, res) => {
  const pets = await petService.getNearbyPets({
    userId: req.user.id,
    latitude: req.query.latitude,
    longitude: req.query.longitude,
    radiusKm: req.query.radius_km,
  });

  res.status(200).json({ pets });
});

const getCrossedPets = asyncHandler(async (req, res) => {
  const crossed = await petService.getCrossedPets({
    userId: req.user.id,
    queryParams: req.query,
  });

  res.status(200).json(crossed);
});

const getMapPets = asyncHandler(async (req, res) => {
  const mapped = await petService.getMapPets({
    userId: req.user.id,
    queryParams: req.query,
  });

  res.status(200).json(mapped);
});

const setWalkMode = asyncHandler(async (req, res) => {
  const pet = await petService.setWalkMode({
    userId: req.user.id,
    petId: Number(req.params.id),
    payload: req.body,
  });

  res.status(200).json({ pet });
});

const getTimeline = asyncHandler(async (req, res) => {
  const timeline = await petService.getTimeline({
    userId: req.user.id,
    petId: Number(req.params.id),
  });

  res.status(200).json({ timeline });
});

const getHealthRecord = asyncHandler(async (req, res) => {
  const health = await petService.getHealthRecord({
    userId: req.user.id,
    petId: Number(req.params.id),
  });

  res.status(200).json({ health });
});

const upsertHealthRecord = asyncHandler(async (req, res) => {
  const health = await petService.upsertHealthRecord({
    userId: req.user.id,
    petId: Number(req.params.id),
    payload: req.body,
  });

  res.status(200).json({ health });
});

const createReminder = asyncHandler(async (req, res) => {
  const reminder = await petService.createReminder({
    userId: req.user.id,
    petId: Number(req.params.id),
    payload: req.body,
  });

  res.status(201).json({ reminder });
});

const getReminders = asyncHandler(async (req, res) => {
  const reminders = await petService.getReminders({
    userId: req.user.id,
    petId: Number(req.params.id),
    queryParams: req.query,
  });

  res.status(200).json({ reminders });
});

const updateReminderStatus = asyncHandler(async (req, res) => {
  const reminder = await petService.updateReminderStatus({
    userId: req.user.id,
    petId: Number(req.params.id),
    reminderId: Number(req.params.reminderId),
    payload: req.body,
  });

  res.status(200).json({ reminder });
});

const interactWithPet = asyncHandler(async (req, res) => {
  const result = await petService.interactWithPet({
    userId: req.user.id,
    payload: req.body,
  });

  res.status(200).json(result);
});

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
  getTimeline,
  getHealthRecord,
  upsertHealthRecord,
  createReminder,
  getReminders,
  updateReminderStatus,
  interactWithPet,
};
