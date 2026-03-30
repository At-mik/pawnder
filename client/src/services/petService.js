import api from './api.js';

export const createPet = async (formData) => {
  const { data } = await api.post('/pets', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return data;
};

export const updatePet = async ({ petId, formData }) => {
  const { data } = await api.put(`/pets/${petId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return data;
};

export const fetchMyPets = async () => {
  const { data } = await api.get('/pets/my');
  return data;
};

export const fetchAllPets = async () => {
  const { data } = await api.get('/pets');
  return data;
};

export const fetchPetById = async (petId) => {
  const { data } = await api.get(`/pets/${petId}`);
  return data;
};

export const fetchPetPassport = async (petId) => {
  const { data } = await api.get(`/pets/${petId}/passport`);
  return data;
};

export const fetchPetTimeline = async (petId) => {
  const { data } = await api.get(`/pets/${petId}/timeline`);
  return data;
};

export const fetchPetHealth = async (petId) => {
  const { data } = await api.get(`/pets/${petId}/health`);
  return data;
};

export const upsertPetHealth = async (petId, payload) => {
  const { data } = await api.put(`/pets/${petId}/health`, payload);
  return data;
};

export const fetchPetReminders = async (petId, includeDone = false) => {
  const { data } = await api.get(`/pets/${petId}/reminders`, {
    params: {
      include_done: includeDone,
    },
  });

  return data;
};

export const createPetReminder = async (petId, payload) => {
  const { data } = await api.post(`/pets/${petId}/reminders`, payload);
  return data;
};

export const updatePetReminderStatus = async (petId, reminderId, status) => {
  const { data } = await api.patch(`/pets/${petId}/reminders/${reminderId}`, { status });
  return data;
};

export const fetchNearbyPets = async ({ latitude, longitude, radiusKm = 5 }) => {
  const { data } = await api.get('/pets/nearby', {
    params: {
      latitude,
      longitude,
      radius_km: radiusKm,
    },
  });

  return data;
};

export const fetchCrossedPets = async ({ latitude, longitude, actorPetId }) => {
  const { data } = await api.get('/pets/crossed', {
    params: {
      latitude,
      longitude,
      actorPetId,
    },
  });

  return data;
};

export const fetchMapPets = async ({ latitude, longitude, radiusKm = 5, actorPetId }) => {
  const { data } = await api.get('/pets/map', {
    params: {
      latitude,
      longitude,
      radius_km: radiusKm,
      actorPetId,
    },
  });

  return data;
};

export const setPetWalkMode = async ({ petId, active }) => {
  const { data } = await api.patch(`/pets/${petId}/walk-mode`, { active });
  return data;
};

export const interactWithPet = async (payload) => {
  const { data } = await api.post('/pets/interact', payload);
  return data;
};
