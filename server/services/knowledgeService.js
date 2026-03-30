import knowledgeRepository from '../repositories/knowledgeRepository.js';

const getKnowledgeResources = async ({ queryParams }) => {
  const breed = queryParams.breed || null;
  const topic = queryParams.topic || null;

  return knowledgeRepository.getKnowledgeResources({
    breed,
    topic,
    limit: 30,
  });
};

export default {
  getKnowledgeResources,
};
