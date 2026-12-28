import 'dotenv/config';

const missing = ['JWT_SECRET', 'MODEL_URL'].filter(name => !process.env[name]);
if (missing.length) {
  console.error(`Missing in backend/.env: ${missing.join(', ')} (see .env.example)`);
  process.exit(1);
}

export const JWT_SECRET = process.env.JWT_SECRET;
