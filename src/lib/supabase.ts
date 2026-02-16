import { createClient } from '@supabase/supabase-js';

// Initialize database client
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables. Check your .env file.');
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    // Use implicit flow so email confirmation redirects with #access_token in
    // the URL hash. This is auto-detected by the client (detectSessionInUrl
    // defaults to true) and works even when the user opens the verification
    // link in a different tab/browser — unlike PKCE which silently fails if
    // the code_verifier in localStorage is missing.
    flowType: 'implicit',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export { supabase };