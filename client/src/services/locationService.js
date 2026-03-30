import api from './api.js';

export const pingLocation = async ({ latitude, longitude, actorPetId }) => {
  const { data } = await api.post('/location/ping', {
    latitude,
    longitude,
    actorPetId,
  });

  return data;
};

export const updateLiveLocation = async ({
  latitude,
  longitude,
  actorPetId,
  radiusMeters,
}) => {
  const { data } = await api.post('/location/update', {
    latitude,
    longitude,
    actorPetId,
    radiusMeters,
  });

  return data;
};
