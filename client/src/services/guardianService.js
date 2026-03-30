import api from './api.js';

export const fetchMyGuardianProfile = async () => {
  const { data } = await api.get('/guardians/me');
  return data;
};

export const updateMyGuardianProfile = async (payload) => {
  const { data } = await api.put('/guardians/me', payload);
  return data;
};
