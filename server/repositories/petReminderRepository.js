import { query } from '../config/db.js';

const createReminder = async ({ petId, reminderType, message, reminderTime }) => {
  const sql = `
    INSERT INTO pet_care_reminders (pet_id, reminder_type, message, reminder_time)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;

  const { rows } = await query(sql, [petId, reminderType, message, reminderTime]);
  return rows[0];
};

const getRemindersByPetId = async (petId, includeDone = false) => {
  const sql = includeDone
    ? `
      SELECT *
      FROM pet_care_reminders
      WHERE pet_id = $1
      ORDER BY reminder_time ASC
    `
    : `
      SELECT *
      FROM pet_care_reminders
      WHERE pet_id = $1
        AND status = 'PENDING'
      ORDER BY reminder_time ASC
    `;

  const { rows } = await query(sql, [petId]);
  return rows;
};

const updateReminderStatus = async ({ reminderId, petId, status }) => {
  const sql = `
    UPDATE pet_care_reminders
    SET status = $1
    WHERE id = $2
      AND pet_id = $3
    RETURNING *
  `;

  const { rows } = await query(sql, [status, reminderId, petId]);
  return rows[0] || null;
};

const countOverdueHungryReminders = async (petId) => {
  const sql = `
    SELECT COUNT(*)::int AS count
    FROM pet_care_reminders
    WHERE pet_id = $1
      AND status = 'PENDING'
      AND reminder_type = 'Feeding'
      AND reminder_time <= NOW()
  `;

  const { rows } = await query(sql, [petId]);
  return rows[0]?.count || 0;
};

export default {
  createReminder,
  getRemindersByPetId,
  updateReminderStatus,
  countOverdueHungryReminders,
};
