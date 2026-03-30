import api from './api.js';

export const fetchLostPetAlerts = async ({ latitude, longitude, radiusKm = 20, status = 'ACTIVE' } = {}) => {
  const { data } = await api.get('/lost-alerts', {
    params: {
      latitude,
      longitude,
      radius_km: radiusKm,
      status,
    },
  });

  return data;
};

export const createLostPetAlert = async (payload) => {
  const { data } = await api.post('/lost-alerts', payload);
  return data;
};

export const updateLostPetAlertStatus = async (alertId, status) => {
  const { data } = await api.patch(`/lost-alerts/${alertId}`, { status });
  return data;
};
