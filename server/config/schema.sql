-- Pawnder PostgreSQL schema (pet-first digital identity platform)

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS cube;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipping cube extension (insufficient privilege).';
END $$;

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS earthdistance;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipping earthdistance extension (insufficient privilege).';
END $$;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guardians (
  guardian_id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255),
  age INTEGER,
  city VARCHAR(120),
  profile_photo TEXT,
  experience_with_pets TEXT,
  google_id VARCHAR(255),
  facebook_id VARCHAR(255),
  instagram_handle VARCHAR(255),
  verified_status BOOLEAN NOT NULL DEFAULT FALSE,
  playdates_count INTEGER NOT NULL DEFAULT 0,
  community_reputation INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE guardians ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE guardians ADD COLUMN IF NOT EXISTS profile_photo TEXT;
ALTER TABLE guardians ADD COLUMN IF NOT EXISTS google_id VARCHAR(255);
ALTER TABLE guardians ADD COLUMN IF NOT EXISTS facebook_id VARCHAR(255);
ALTER TABLE guardians ADD COLUMN IF NOT EXISTS instagram_handle VARCHAR(255);

CREATE TABLE IF NOT EXISTS pets (
  id SERIAL PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  passport_id VARCHAR(24) UNIQUE,
  country_code VARCHAR(10) NOT NULL DEFAULT 'IND',
  name VARCHAR(120) NOT NULL,
  breed VARCHAR(120) NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0),
  gender VARCHAR(30) NOT NULL,
  bio TEXT,
  photo_url TEXT,
  photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  weight_kg DOUBLE PRECISION,
  fur_color VARCHAR(80),
  eye_color VARCHAR(80),
  temperament VARCHAR(120),
  favorite_activities JSONB NOT NULL DEFAULT '[]'::jsonb,
  personality_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  mood VARCHAR(40) NOT NULL DEFAULT 'Happy',
  walk_mode_active BOOLEAN NOT NULL DEFAULT FALSE,
  age_stage VARCHAR(20) NOT NULL DEFAULT 'Young',
  avatar_url TEXT,
  last_fed_at TIMESTAMPTZ,
  last_walk_at TIMESTAMPTZ,
  last_playdate_at TIMESTAMPTZ,
  lost_status BOOLEAN NOT NULL DEFAULT FALSE,
  lost_last_seen_text TEXT,
  lost_last_seen_latitude DOUBLE PRECISION,
  lost_last_seen_longitude DOUBLE PRECISION,
  lost_last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE pets ADD COLUMN IF NOT EXISTS passport_id VARCHAR(24);
ALTER TABLE pets ADD COLUMN IF NOT EXISTS country_code VARCHAR(10) NOT NULL DEFAULT 'IND';
ALTER TABLE pets ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS weight_kg DOUBLE PRECISION;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS fur_color VARCHAR(80);
ALTER TABLE pets ADD COLUMN IF NOT EXISTS eye_color VARCHAR(80);
ALTER TABLE pets ADD COLUMN IF NOT EXISTS temperament VARCHAR(120);
ALTER TABLE pets ADD COLUMN IF NOT EXISTS favorite_activities JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS personality_tags JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS mood VARCHAR(40) NOT NULL DEFAULT 'Happy';
ALTER TABLE pets ADD COLUMN IF NOT EXISTS walk_mode_active BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS age_stage VARCHAR(20) NOT NULL DEFAULT 'Young';
ALTER TABLE pets ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS last_fed_at TIMESTAMPTZ;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS last_walk_at TIMESTAMPTZ;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS last_playdate_at TIMESTAMPTZ;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS lost_status BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS lost_last_seen_text TEXT;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS lost_last_seen_latitude DOUBLE PRECISION;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS lost_last_seen_longitude DOUBLE PRECISION;
ALTER TABLE pets ADD COLUMN IF NOT EXISTS lost_last_seen_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS pet_interactions (
  id SERIAL PRIMARY KEY,
  actor_pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  target_pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  interaction_type VARCHAR(10) NOT NULL CHECK (interaction_type IN ('LIKE', 'PASS')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(actor_pet_id, target_pet_id),
  CHECK (actor_pet_id <> target_pet_id)
);

CREATE TABLE IF NOT EXISTS cross_paths (
  id SERIAL PRIMARY KEY,
  pet1_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  pet2_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (pet1_id <> pet2_id)
);

CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  pet1_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  pet2_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(pet1_id, pet2_id),
  CHECK (pet1_id < pet2_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pet_health_records (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER UNIQUE NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  vaccination_status TEXT,
  last_vet_visit DATE,
  weight_kg DOUBLE PRECISION,
  allergies TEXT,
  special_notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pet_care_reminders (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  reminder_type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  reminder_time TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pet_activities (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  activity_type VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  distance_km DOUBLE PRECISION,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pet_knowledge_resources (
  id SERIAL PRIMARY KEY,
  breed VARCHAR(120) NOT NULL,
  topic VARCHAR(120) NOT NULL,
  title VARCHAR(160) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pet_services (
  id SERIAL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  service_type VARCHAR(60) NOT NULL,
  address TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lost_pet_alerts (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  reporter_guardian_id INTEGER REFERENCES guardians(guardian_id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  last_seen_location TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_guardians_user_id ON guardians(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_guardians_google_id_unique
  ON guardians(google_id) WHERE google_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_guardians_facebook_id_unique
  ON guardians(facebook_id) WHERE facebook_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_guardians_instagram_handle_unique
  ON guardians(instagram_handle) WHERE instagram_handle IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pets_owner_id ON pets(owner_id);
CREATE INDEX IF NOT EXISTS idx_pets_passport_id ON pets(passport_id);
CREATE INDEX IF NOT EXISTS idx_pets_latitude ON pets(latitude);
CREATE INDEX IF NOT EXISTS idx_pets_longitude ON pets(longitude);
CREATE INDEX IF NOT EXISTS idx_pets_lat_lng ON pets(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_interactions_target ON pet_interactions(target_pet_id);
CREATE INDEX IF NOT EXISTS idx_cross_paths_pet1 ON cross_paths(pet1_id);
CREATE INDEX IF NOT EXISTS idx_cross_paths_pet2 ON cross_paths(pet2_id);
CREATE INDEX IF NOT EXISTS idx_cross_paths_timestamp ON cross_paths(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_matches_pet1 ON matches(pet1_id);
CREATE INDEX IF NOT EXISTS idx_matches_pet2 ON matches(pet2_id);
CREATE INDEX IF NOT EXISTS idx_messages_match_id ON messages(match_id);
CREATE INDEX IF NOT EXISTS idx_health_pet_id ON pet_health_records(pet_id);
CREATE INDEX IF NOT EXISTS idx_reminders_pet_id ON pet_care_reminders(pet_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status_time ON pet_care_reminders(status, reminder_time);
CREATE INDEX IF NOT EXISTS idx_activities_pet_time ON pet_activities(pet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_knowledge_breed_topic ON pet_knowledge_resources(breed, topic);
CREATE INDEX IF NOT EXISTS idx_services_type ON pet_services(service_type);
CREATE INDEX IF NOT EXISTS idx_services_lat_lng ON pet_services(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_lost_alerts_status ON lost_pet_alerts(status);
