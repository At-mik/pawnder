import { query } from '../config/db.js';

const upsertInteraction = async ({ actorPetId, targetPetId, interactionType }) => {
  const sql = `
    INSERT INTO pet_interactions (actor_pet_id, target_pet_id, interaction_type)
    VALUES ($1, $2, $3)
    ON CONFLICT (actor_pet_id, target_pet_id)
    DO UPDATE
      SET interaction_type = EXCLUDED.interaction_type,
          created_at = NOW()
    RETURNING *
  `;

  const { rows } = await query(sql, [actorPetId, targetPetId, interactionType]);
  return rows[0];
};

const hasLike = async ({ actorPetId, targetPetId }) => {
  const sql = `
    SELECT id
    FROM pet_interactions
    WHERE actor_pet_id = $1
      AND target_pet_id = $2
      AND interaction_type = 'LIKE'
    LIMIT 1
  `;

  const { rows } = await query(sql, [actorPetId, targetPetId]);
  return Boolean(rows[0]);
};

export default {
  upsertInteraction,
  hasLike,
};
