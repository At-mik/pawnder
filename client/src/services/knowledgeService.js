import api from './api.js';

export const fetchKnowledgeResources = async ({ breed, topic }) => {
  const { data } = await api.get('/knowledge', {
    params: {
      breed,
      topic,
    },
  });

  return data;
};
