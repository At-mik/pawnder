import { query } from '../config/db.js';

const getHealthRecordByPetId = async (petId) => {
  const sql = `
    SELECT *
    FROM pet_health_records
    WHERE pet_id = $1
    LIMIT 1
  `;

  const { rows } = await query(sql, [petId]);
  return rows[0] || null;
};

const upsertHealthRecord = async ({
  petId,
  vaccinationStatus,
  lastVetVisit,
  weightKg,
  allergies,
  specialNotes,
}) => {
  const sql = `
    INSERT INTO pet_health_records (
      pet_id,
      vaccination_status,
      last_vet_visit,
      weight_kg,
      allergies,
      special_notes,
      updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, NOW())
    ON CONFLICT (pet_id)
    DO UPDATE SET
      vaccination_status = EXCLUDED.vaccination_status,
      last_vet_visit = EXCLUDED.last_vet_visit,
      weight_kg = EXCLUDED.weight_kg,
      allergies = EXCLUDED.allergies,
      special_notes = EXCLUDED.special_notes,
      updated_at = NOW()
    RETURNING *
  `;

  const { rows } = await query(sql, [
    petId,
    vaccinationStatus,
    lastVetVisit,
    weightKg,
    allergies,
    specialNotes,
  ]);

  return rows[0];
};

export default {
  getHealthRecordByPetId,
  upsertHealthRecord,
};
