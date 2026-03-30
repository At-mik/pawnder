import api from './api.js';

export const fetchNearbyServices = async ({ latitude, longitude, radiusKm = 8 }) => {
  const { data } = await api.get('/services/nearby', {
    params: {
      latitude,
      longitude,
      radius_km: radiusKm,
    },
  });

  return data;
};
