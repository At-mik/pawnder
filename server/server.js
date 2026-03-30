import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });

const requiredEnvironmentVariables = ['JWT_SECRET'];
const missingVariables = requiredEnvironmentVariables.filter(
  (variableName) => !process.env[variableName],
);

if (missingVariables.length) {
  console.error(
    `Missing required environment variable(s): ${missingVariables.join(', ')}`,
  );
  process.exit(1);
}

try {
  await import('./index.js');
} catch (error) {
  console.error(`Failed to initialize server: ${error.message}`);
  process.exit(1);
}
