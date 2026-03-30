import api from './api.js';

export const fetchMatches = async () => {
  const { data } = await api.get('/matches');
  return data;
};
