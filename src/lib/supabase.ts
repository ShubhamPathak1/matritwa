import { createClient } from '@supabase/supabase-js';


// Initialize database client
const supabaseUrl = 'https://zakngbqalenzfhccfwwd.supabase.co';
const supabaseKey = 'sb_publishable_XfmLVvGbIAMtVdQ65JdXgQ_JvQCljB6';
const supabase = createClient(supabaseUrl, supabaseKey);


export { supabase };