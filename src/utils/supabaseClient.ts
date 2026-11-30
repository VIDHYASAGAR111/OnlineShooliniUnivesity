import { createClient } from '@supabase/supabase-js';
import {
  CENTRAL_LEADS_SUPABASE_PUBLISHABLE_KEY,
  CENTRAL_LEADS_SUPABASE_URL,
} from '../data/universityData';

// Client-safe Supabase SDK initialized ONLY with public publishable key
// (Never put service_role keys in frontend code)
export const supabaseClient = createClient(
  CENTRAL_LEADS_SUPABASE_URL,
  CENTRAL_LEADS_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
