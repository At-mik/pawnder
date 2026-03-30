import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import bcrypt from 'bcrypt';
import pool, { query as dbQuery } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const AHMEDABAD_LOCATIONS = [
  { name: 'Sabarmati Riverfront', latitude: 23.0286, longitude: 72.5762 },
  { name: 'Riverfront Park', latitude: 23.0225, longitude: 72.5714 },
  { name: 'Prahlad Nagar Garden', latitude: 23.0114, longitude: 72.5047 },
  { name: 'Parimal Garden', latitude: 23.0258, longitude: 72.5595 },
  { name: 'Kankaria Lake', latitude: 22.9908, longitude: 72.6042 },
  { name: 'Science City Park', latitude: 23.0807, longitude: 72.4925 },
  { name: 'Vastrapur Lake', latitude: 23.0395, longitude: 72.5294 },
  { name: 'Thaltej Park', latitude: 23.0548, longitude: 72.5126 },
  { name: 'Law Garden', latitude: 23.0227, longitude: 72.5586 },
  { name: 'Memnagar Lake', latitude: 23.0492, longitude: 72.5384 },
];

const OWNER_SEEDS = [
  { name: 'Demo Guardian', email: 'demo@pawnder.com', city: 'Ahmedabad', age: 30, verified: true },
  { name: 'Aarav Mehta', email: 'aarav@pawnder.com', city: 'Ahmedabad', age: 31, verified: true },
  { name: 'Mira Shah', email: 'mira@pawnder.com', city: 'Ahmedabad', age: 28, verified: false },
  { name: 'Neel Patel', email: 'neel@pawnder.com', city: 'Ahmedabad', age: 33, verified: true },
  { name: 'Ishita Rao', email: 'ishita@pawnder.com', city: 'Ahmedabad', age: 27, verified: false },
  { name: 'Rohan Desai', email: 'rohan@pawnder.com', city: 'Ahmedabad', age: 34, verified: true },
  { name: 'Kavya Trivedi', email: 'kavya@pawnder.com', city: 'Ahmedabad', age: 29, verified: false },
  { name: 'Yash Bhatt', email: 'yash@pawnder.com', city: 'Ahmedabad', age: 32, verified: false },
  { name: 'Anaya Joshi', email: 'anaya@pawnder.com', city: 'Ahmedabad', age: 26, verified: true },
  { name: 'Viren Soni', email: 'viren@pawnder.com', city: 'Ahmedabad', age: 35, verified: false },
  { name: 'Pooja Amin', email: 'pooja@pawnder.com', city: 'Ahmedabad', age: 30, verified: true },
  { name: 'Dev Panchal', email: 'dev@pawnder.com', city: 'Ahmedabad', age: 29, verified: false },
];

const DOG_NAMES = [
  'Panda', 'Bruno', 'Milo', 'Luna', 'Rocky', 'Coco', 'Simba', 'Nala', 'Oreo', 'Toffee',
  'Buddy', 'Bella', 'Max', 'Chiku', 'Bailey', 'Shadow', 'Daisy', 'Leo', 'Mochi', 'Tuffy',
  'Bingo', 'Snowy', 'Rex', 'Misty', 'Zoro', 'Cookie', 'Poppy', 'Bolt', 'Tyson', 'Golu',
  'Nova', 'Kaju', 'Lucky', 'Peanut', 'Niko', 'Ruby', 'Fudge', 'Sultan', 'Bonnie', 'Scout',
];

const BREEDS = [
  'Golden Retriever',
  'Labrador Retriever',
  'Siberian Husky',
  'Shiba Inu',
  'German Shepherd',
  'Indie dog',
  'Beagle',
  'Pug',
];

const PERSONALITY_TAG_SETS = [
  ['Friendly', 'Playful', 'Good with other dogs'],
  ['Energetic', 'Protective', 'Good with puppies'],
  ['Calm', 'Friendly', 'Shy'],
  ['Playful', 'Energetic', 'Friendly'],
  ['Protective', 'Calm', 'Good with puppies'],
];

const ACTIVITY_SETS = [
  ['Riverfront sprint', 'Fetch session', 'Evening walk'],
  ['Sniff walk', 'Social playdate', 'Ball chase'],
  ['Morning jog', 'Training drills', 'Water break stroll'],
  ['Park meetup', 'Trail walk', 'Agility play'],
];

const FUR_COLORS = ['Golden', 'Black', 'Brown', 'Cream', 'White', 'Tricolor', 'Rust'];
const EYE_COLORS = ['Brown', 'Hazel', 'Amber'];
const TEMPERAMENTS = ['Gentle', 'Alert', 'Curious', 'Loyal', 'Social'];

const CHAT_SNIPPETS = [
  'Want to meet for a walk near Riverfront?',
  'Panda gets playful after 6 PM, free today?',
  'Let us start with a short leash intro.',
  'Bruno is friendly with all energy levels.',
  'Vastrapur Lake on Sunday morning?',
  'Perfect, bringing treats and water bowl.',
];

const KNOWLEDGE_TOPICS = [
  'Home training',
  'Healthy dog food',
  'Exercise routines',
  'Running strategies',
  'Behavior training',
  'Home care tips',
];

const SERVICES = [
  { name: 'Riverfront Pet Clinic', type: 'Vet clinic', location: 'Sabarmati Riverfront', latitude: 23.0302, longitude: 72.5771 },
  { name: 'Vastrapur Groom Studio', type: 'Pet grooming', location: 'Vastrapur Lake', latitude: 23.0401, longitude: 72.5285 },
  { name: 'Kankaria Dog Park Circle', type: 'Dog parks', location: 'Kankaria Lake', latitude: 22.9915, longitude: 72.6051 },
  { name: 'Prahlad Paw Hostel', type: 'Pet hostels', location: 'Prahlad Nagar', latitude: 23.0125, longitude: 72.5038 },
  { name: 'Science City Canine Coach', type: 'Dog trainers', location: 'Science City', latitude: 23.0822, longitude: 72.4917 },
  { name: 'Thaltej VetCare', type: 'Vet clinics', location: 'Thaltej', latitude: 23.0561, longitude: 72.5131 },
  { name: 'Parimal Groom Den', type: 'Pet grooming', location: 'Parimal Garden', latitude: 23.0264, longitude: 72.5601 },
  { name: 'Memnagar Agility Yard', type: 'Dog trainers', location: 'Memnagar', latitude: 23.0498, longitude: 72.5377 },
  { name: 'Law Garden Paw Hostel', type: 'Pet hostels', location: 'Law Garden', latitude: 23.0231, longitude: 72.5592 },
  { name: 'Riverfront Puppy Park', type: 'Dog parks', location: 'Sabarmati Riverfront', latitude: 23.0278, longitude: 72.5753 },
];

const deterministicOffset = (seed, range = 0.0028) => {
  const raw = Math.sin(seed * 97.123) * 10000;
  const normalized = raw - Math.floor(raw);
  return (normalized - 0.5) * range;
};

const normalizePair = (petA, petB) => {
  const pet1Id = Number(petA) < Number(petB) ? Number(petA) : Number(petB);
  const pet2Id = Number(petA) < Number(petB) ? Number(petB) : Number(petA);
  return { pet1Id, pet2Id };
};

const ageToStage = (age) => {
  if (age < 1) return 'Puppy';
  if (age <= 3) return 'Young';
  if (age <= 8) return 'Adult';
  return 'Senior';
};

const avatarForPet = (breed, stage) =>
  `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(`${breed}-${stage}`)}&backgroundColor=1d4ed8,fbbf24`;

const query = async (sql, params = []) => {
  try {
    return await dbQuery(sql, params);
  } catch (error) {
    if (error?.code === '23505') {
      console.warn(`Seed warning (duplicate skipped): ${error.detail || error.message}`);
      return { rows: [] };
    }

    throw error;
  }
};

const runSchema = async () => {
  const schemaPath = path.resolve(__dirname, '../config/schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  await query(schemaSql);
};

const truncateCommunityTables = async () => {
  await query(
    `
    TRUNCATE TABLE
      messages,
      matches,
      pet_interactions,
      cross_paths,
      pet_care_reminders,
      pet_activities,
      pet_health_records,
      lost_pet_alerts,
      pets,
      guardians,
      users,
      pet_knowledge_resources,
      pet_services
    RESTART IDENTITY CASCADE
  `,
  );
};

const insertUsersAndGuardians = async () => {
  const passwordHash = await bcrypt.hash('demo1234', 10);
  const guardians = [];

  for (let index = 0; index < OWNER_SEEDS.length; index += 1) {
    const owner = OWNER_SEEDS[index];

    const userSql = `
      INSERT INTO users (name, email, password)
      VALUES ($1, $2, $3)
      ON CONFLICT (email) DO UPDATE
        SET name = EXCLUDED.name
      RETURNING id, name, email
    `;

    const { rows: userRows } = await query(userSql, [owner.name, owner.email, passwordHash]);
    const user = userRows[0];

    const guardianSql = `
      INSERT INTO guardians (
        user_id,
        name,
        email,
        age,
        city,
        profile_photo,
        experience_with_pets,
        verified_status,
        playdates_count,
        community_reputation
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (user_id) DO UPDATE
        SET name = EXCLUDED.name,
            email = EXCLUDED.email,
            age = EXCLUDED.age,
            city = EXCLUDED.city,
            profile_photo = EXCLUDED.profile_photo,
            experience_with_pets = EXCLUDED.experience_with_pets,
            verified_status = EXCLUDED.verified_status,
            playdates_count = EXCLUDED.playdates_count,
            community_reputation = EXCLUDED.community_reputation
      RETURNING *
    `;

    const { rows: guardianRows } = await query(guardianSql, [
      user.id,
      owner.name,
      owner.email,
      owner.age,
      owner.city,
      `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(owner.name)}`,
      index % 2 === 0 ? 'Experienced with medium-large breeds' : 'Comfortable with socializing rescue pets',
      owner.verified,
      4 + index,
      60 + index * 3,
    ]);

    guardians.push({ user, guardian: guardianRows[0] });
  }

  return guardians;
};

const insertPets = async (guardianUsers) => {
  const pets = [];

  for (let index = 0; index < 40; index += 1) {
    const { user } = guardianUsers[index % guardianUsers.length];
    const location = AHMEDABAD_LOCATIONS[index % AHMEDABAD_LOCATIONS.length];
    const name = DOG_NAMES[index % DOG_NAMES.length];
    const breed = BREEDS[index % BREEDS.length];
    const age = (index % 9) + 0.5;
    const ageStage = ageToStage(age);
    const latitude = Number((location.latitude + deterministicOffset(index + 1, 0.0032)).toFixed(6));
    const longitude = Number((location.longitude + deterministicOffset(index + 11, 0.0032)).toFixed(6));
    const photoUrls = [
      `https://placedog.net/640/640?id=${index + 100}`,
      `https://placedog.net/640/640?id=${index + 300}`,
    ];

    const sql = `
      INSERT INTO pets (
        owner_id,
        passport_id,
        country_code,
        name,
        breed,
        age,
        gender,
        bio,
        photo_url,
        photo_urls,
        latitude,
        longitude,
        weight_kg,
        fur_color,
        eye_color,
        temperament,
        favorite_activities,
        personality_tags,
        mood,
        age_stage,
        avatar_url,
        last_fed_at,
        last_walk_at,
        last_playdate_at
      )
      VALUES (
        $1,
        $2,
        'IND',
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        $9::jsonb,
        $10,
        $11,
        $12,
        $13,
        $14,
        $15,
        $16::jsonb,
        $17::jsonb,
        $18,
        $19,
        $20,
        $21,
        $22,
        $23
      )
      ON CONFLICT (passport_id) DO UPDATE
        SET owner_id = EXCLUDED.owner_id,
            name = EXCLUDED.name,
            breed = EXCLUDED.breed,
            age = EXCLUDED.age,
            gender = EXCLUDED.gender,
            bio = EXCLUDED.bio,
            photo_url = EXCLUDED.photo_url,
            photo_urls = EXCLUDED.photo_urls,
            latitude = EXCLUDED.latitude,
            longitude = EXCLUDED.longitude,
            weight_kg = EXCLUDED.weight_kg,
            fur_color = EXCLUDED.fur_color,
            eye_color = EXCLUDED.eye_color,
            temperament = EXCLUDED.temperament,
            favorite_activities = EXCLUDED.favorite_activities,
            personality_tags = EXCLUDED.personality_tags,
            mood = EXCLUDED.mood,
            age_stage = EXCLUDED.age_stage,
            avatar_url = EXCLUDED.avatar_url,
            last_fed_at = EXCLUDED.last_fed_at,
            last_walk_at = EXCLUDED.last_walk_at,
            last_playdate_at = EXCLUDED.last_playdate_at
      RETURNING *
    `;

    const { rows } = await query(sql, [
      user.id,
      `PW-IND-${82000 + index}`,
      name,
      breed,
      age,
      index % 2 === 0 ? 'Male' : 'Female',
      `${name} is a social ${breed} often seen near ${location.name}. Loves making new dog friends.`,
      photoUrls[0],
      JSON.stringify(photoUrls),
      latitude,
      longitude,
      Number((8 + (index % 9) * 1.4).toFixed(1)),
      FUR_COLORS[index % FUR_COLORS.length],
      EYE_COLORS[index % EYE_COLORS.length],
      TEMPERAMENTS[index % TEMPERAMENTS.length],
      JSON.stringify(ACTIVITY_SETS[index % ACTIVITY_SETS.length]),
      JSON.stringify(PERSONALITY_TAG_SETS[index % PERSONALITY_TAG_SETS.length]),
      index % 3 === 0 ? 'Energetic' : index % 3 === 1 ? 'Happy' : 'Calm',
      ageStage,
      avatarForPet(breed, ageStage),
      new Date(Date.now() - (index % 6) * 60 * 60 * 1000),
      new Date(Date.now() - (index % 4) * 60 * 60 * 1000),
      new Date(Date.now() - (index % 12) * 60 * 60 * 1000),
    ]);

    pets.push(rows[0]);
  }

  return pets;
};

const insertHealthRecords = async (pets) => {
  for (let index = 0; index < pets.length; index += 1) {
    const pet = pets[index];

    const sql = `
      INSERT INTO pet_health_records (
        pet_id,
        vaccination_status,
        last_vet_visit,
        weight_kg,
        allergies,
        special_notes
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (pet_id) DO UPDATE
        SET vaccination_status = EXCLUDED.vaccination_status,
            last_vet_visit = EXCLUDED.last_vet_visit,
            weight_kg = EXCLUDED.weight_kg,
            allergies = EXCLUDED.allergies,
            special_notes = EXCLUDED.special_notes,
            updated_at = NOW()
    `;

    await query(sql, [
      pet.id,
      index % 2 === 0 ? 'Up to date' : 'Due in next month',
      new Date(Date.now() - (30 + index) * 24 * 60 * 60 * 1000),
      pet.weight_kg,
      index % 7 === 0 ? 'Mild grain sensitivity' : 'None reported',
      'Record stored for guardian reference only. No medical advice in app.',
    ]);
  }
};

const insertReminders = async (pets) => {
  const reminderTypes = ['Feeding', 'Walk', 'Water', 'Vaccination', 'Medicine', 'Bath'];

  for (let index = 0; index < pets.length; index += 1) {
    const pet = pets[index];

    for (let offset = 0; offset < 2; offset += 1) {
      const type = reminderTypes[(index + offset) % reminderTypes.length];
      const message =
        type === 'Feeding'
          ? `${pet.name} is hungry – dinner time.`
          : `${pet.name} reminder: ${type.toLowerCase()} time.`;

      const sql = `
        INSERT INTO pet_care_reminders (pet_id, reminder_type, message, reminder_time, status)
        VALUES ($1, $2, $3, $4, $5)
      `;

      await query(sql, [
        pet.id,
        type,
        message,
        new Date(Date.now() + (index + offset + 1) * 25 * 60 * 1000),
        'PENDING',
      ]);
    }
  }
};

const insertActivities = async (pets) => {
  for (let index = 0; index < pets.length; index += 1) {
    const pet = pets[index];

    const activityRows = [
      {
        type: 'WALK',
        desc: `${pet.name} walked ${(2.2 + (index % 4) * 0.6).toFixed(1)} km today.`,
        distance: Number((2.2 + (index % 4) * 0.6).toFixed(1)),
      },
      {
        type: 'CROSS_PATH',
        desc: `${pet.name} crossed paths with a new friend near ${AHMEDABAD_LOCATIONS[index % AHMEDABAD_LOCATIONS.length].name}.`,
        distance: null,
      },
      {
        type: 'PARK_VISIT',
        desc: `${pet.name} visited ${AHMEDABAD_LOCATIONS[(index + 2) % AHMEDABAD_LOCATIONS.length].name}.`,
        distance: null,
      },
    ];

    for (let j = 0; j < activityRows.length; j += 1) {
      const activity = activityRows[j];
      const sql = `
        INSERT INTO pet_activities (pet_id, activity_type, description, distance_km, metadata, created_at)
        VALUES ($1, $2, $3, $4, $5::jsonb, $6)
      `;

      await query(sql, [
        pet.id,
        activity.type,
        activity.desc,
        activity.distance,
        JSON.stringify({ source: 'seed' }),
        new Date(Date.now() - (index * 12 + j * 90) * 60 * 1000),
      ]);
    }
  }
};

const insertKnowledge = async () => {
  for (let b = 0; b < BREEDS.length; b += 1) {
    const breed = BREEDS[b];

    for (let t = 0; t < KNOWLEDGE_TOPICS.length; t += 1) {
      const topic = KNOWLEDGE_TOPICS[t];

      const sql = `
        INSERT INTO pet_knowledge_resources (breed, topic, title, content)
        VALUES ($1, $2, $3, $4)
      `;

      await query(sql, [
        breed,
        topic,
        `${breed}: ${topic}`,
        `Practical ${topic.toLowerCase()} guidance for ${breed} guardians. Keep routines consistent, track behavior changes, and adapt based on your pet's energy and temperament.`,
      ]);
    }
  }
};

const insertServices = async () => {
  for (const service of SERVICES) {
    const sql = `
      INSERT INTO pet_services (name, service_type, address, latitude, longitude)
      VALUES ($1, $2, $3, $4, $5)
    `;

    await query(sql, [
      service.name,
      service.type,
      `${service.location}, Ahmedabad`,
      service.latitude,
      service.longitude,
    ]);
  }
};

const insertCrossPaths = async (pets) => {
  const crossPaths = [];

  for (let index = 0; index < 32; index += 1) {
    const petA = pets[index % pets.length];
    let petB = pets[(index * 7 + 9) % pets.length];

    if (petA.owner_id === petB.owner_id) {
      petB = pets[(index * 7 + 13) % pets.length];
    }

    if (!petB || petA.id === petB.id || petA.owner_id === petB.owner_id) {
      continue;
    }

    const { pet1Id, pet2Id } = normalizePair(petA.id, petB.id);
    const spot = AHMEDABAD_LOCATIONS[(index * 3) % AHMEDABAD_LOCATIONS.length];
    const latitude = Number((spot.latitude + deterministicOffset(index + 21, 0.0016)).toFixed(6));
    const longitude = Number((spot.longitude + deterministicOffset(index + 61, 0.0016)).toFixed(6));

    const sql = `
      INSERT INTO cross_paths (pet1_id, pet2_id, latitude, longitude, timestamp)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const { rows } = await query(sql, [
      pet1Id,
      pet2Id,
      latitude,
      longitude,
      new Date(Date.now() - (20 + index * 11) * 60 * 1000),
    ]);

    crossPaths.push(rows[0]);
  }

  return crossPaths;
};

const insertMatchesAndChats = async (pets) => {
  const matches = [];

  for (let index = 0; index < 12; index += 1) {
    const petA = pets[index * 2];
    let petB = pets[index * 2 + 11];

    if (!petA || !petB || petA.owner_id === petB.owner_id) {
      petB = pets[(index * 5 + 17) % pets.length];
    }

    if (!petB || petA.id === petB.id || petA.owner_id === petB.owner_id) {
      continue;
    }

    const { pet1Id, pet2Id } = normalizePair(petA.id, petB.id);

    const interactionSql = `
      INSERT INTO pet_interactions (actor_pet_id, target_pet_id, interaction_type)
      VALUES ($1, $2, 'LIKE')
      ON CONFLICT (actor_pet_id, target_pet_id)
      DO UPDATE SET interaction_type = 'LIKE', created_at = NOW()
    `;

    await query(interactionSql, [petA.id, petB.id]);
    await query(interactionSql, [petB.id, petA.id]);

    const matchSql = `
      INSERT INTO matches (pet1_id, pet2_id, created_at)
      VALUES ($1, $2, $3)
      ON CONFLICT (pet1_id, pet2_id) DO NOTHING
      RETURNING *
    `;

    const { rows } = await query(matchSql, [
      pet1Id,
      pet2Id,
      new Date(Date.now() - (index + 1) * 60 * 60 * 1000),
    ]);

    const match = rows[0];
    if (!match) continue;

    matches.push(match);

    for (let msgIndex = 0; msgIndex < 4; msgIndex += 1) {
      const senderId = msgIndex % 2 === 0 ? petA.owner_id : petB.owner_id;

      const sql = `
        INSERT INTO messages (match_id, sender_id, message, created_at)
        VALUES ($1, $2, $3, $4)
      `;

      await query(sql, [
        match.id,
        senderId,
        CHAT_SNIPPETS[(index + msgIndex) % CHAT_SNIPPETS.length],
        new Date(Date.now() - (index * 40 + msgIndex * 9) * 60 * 1000),
      ]);
    }
  }

  return matches;
};

const insertLostAlerts = async (pets, guardianUsers) => {
  const alerts = [];

  for (let index = 0; index < 3; index += 1) {
    const pet = pets[(index * 9 + 4) % pets.length];
    const guardian = guardianUsers.find((entry) => entry.user.id === pet.owner_id)?.guardian || null;
    const location = AHMEDABAD_LOCATIONS[(index * 4 + 1) % AHMEDABAD_LOCATIONS.length];

    await query(
      `
      UPDATE pets
      SET lost_status = TRUE,
          lost_last_seen_text = $1,
          lost_last_seen_latitude = $2,
          lost_last_seen_longitude = $3,
          lost_last_seen_at = $4,
          mood = 'Shy'
      WHERE id = $5
    `,
      [
        location.name,
        location.latitude,
        location.longitude,
        new Date(Date.now() - (index + 1) * 60 * 60 * 1000),
        pet.id,
      ],
    );

    const sql = `
      INSERT INTO lost_pet_alerts (
        pet_id,
        reporter_guardian_id,
        message,
        last_seen_location,
        latitude,
        longitude,
        status,
        created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7)
      RETURNING *
    `;

    const { rows } = await query(sql, [
      pet.id,
      guardian?.guardian_id || null,
      `Lost Dog: ${pet.name}. Last seen near ${location.name}.`,
      location.name,
      location.latitude,
      location.longitude,
      new Date(Date.now() - (index + 1) * 50 * 60 * 1000),
    ]);

    alerts.push(rows[0]);
  }

  return alerts;
};

export const seedCommunityData = async ({ reset = true, quiet = false } = {}) => {
  if (!pool) {
    throw new Error('Database not connected');
  }

  await runSchema();

  if (reset) {
    await truncateCommunityTables();
  }

  const guardianUsers = await insertUsersAndGuardians();
  const pets = await insertPets(guardianUsers);

  await insertHealthRecords(pets);
  await insertReminders(pets);
  await insertActivities(pets);
  await insertKnowledge();
  await insertServices();

  const crossPaths = await insertCrossPaths(pets);
  const matches = await insertMatchesAndChats(pets);
  const lostAlerts = await insertLostAlerts(pets, guardianUsers);

  const summary = {
    guardians: guardianUsers.length,
    pets: pets.length,
    cross_paths: crossPaths.length,
    matches: matches.length,
    lost_alerts: lostAlerts.length,
    services: SERVICES.length,
    knowledge_articles: BREEDS.length * KNOWLEDGE_TOPICS.length,
    demo_credentials: {
      email: 'demo@pawnder.com',
      password: 'demo1234',
    },
  };

  if (!quiet) {
    console.log('Pawnder digital pet world seeded.');
    console.log(JSON.stringify(summary, null, 2));
  }

  return summary;
};

export const seedPetsIfEmpty = async () => {
  if (!pool) {
    return false;
  }

  await runSchema();

  const { rows } = await query('SELECT COUNT(*)::int AS count FROM pets');
  const petCount = rows[0]?.count ?? 0;

  if (petCount > 0) {
    return false;
  }

  await seedCommunityData({ reset: false, quiet: true });
  console.log('Seeded Pawnder starter pet world (auto-seed).');
  return true;
};

const runFromCli = async () => {
  try {
    await seedCommunityData({ reset: true, quiet: false });
  } finally {
    if (pool) {
      await pool.end();
    }
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runFromCli().catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });
}
