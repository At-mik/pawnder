import api from './api.js';

export const fetchMessages = async (matchId) => {
  const { data } = await api.get('/messages', {
    params: { matchId },
  });

  return data;
};
