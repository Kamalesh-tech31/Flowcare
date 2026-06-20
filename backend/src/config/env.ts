import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

export interface Env {
  PORT: number;
  NODE_ENV: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SUPABASE_ANON_KEY: string;
}

const getEnvOrThrow = (key: string, required = true): string => {
  const value = process.env[key];
  if (required && !value) {
    throw new Error(`Environment Variable Validation Error: Missing required variable ${key}`);
  }
  return value || '';
};

// Validate variables
const PORT = parseInt(process.env.PORT || '5000', 10);
if (isNaN(PORT)) {
  throw new Error(`Environment Variable Validation Error: PORT must be a number`);
}

const NODE_ENV = process.env.NODE_ENV || 'development';

const SUPABASE_URL = getEnvOrThrow('SUPABASE_URL');
if (!SUPABASE_URL.startsWith('http://') && !SUPABASE_URL.startsWith('https://')) {
  throw new Error(`Environment Variable Validation Error: SUPABASE_URL must be a valid URL`);
}

// Service role key is preferred on the backend, fallback to anon key
const SUPABASE_SERVICE_ROLE_KEY = getEnvOrThrow('SUPABASE_SERVICE_ROLE_KEY', false) || getEnvOrThrow('SUPABASE_ANON_KEY');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';

export const env: Env = {
  PORT,
  NODE_ENV,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_ANON_KEY,
};
