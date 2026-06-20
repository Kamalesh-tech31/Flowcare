import { createClient } from '@supabase/supabase-js';
import { env } from './env';

// Initialize Supabase Client
// We utilize the service role key for administrative operations if available, 
// ensuring bypass of Row Level Security (RLS) for server-side queue logic.
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
