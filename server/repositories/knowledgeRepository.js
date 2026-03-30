import { query } from '../config/db.js';

const getKnowledgeResources = async ({ breed, topic, limit = 20 }) => {
  const sql = `
    SELECT *
    FROM pet_knowledge_resources
    WHERE ($1::text IS NULL OR lower(breed) = lower($1))
      AND ($2::text IS NULL OR lower(topic) = lower($2))
    ORDER BY created_at DESC
    LIMIT $3
  `;

  const { rows } = await query(sql, [breed || null, topic || null, limit]);
  return rows;
};

export default {
  getKnowledgeResources,
};
