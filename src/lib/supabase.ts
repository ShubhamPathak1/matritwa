import { createClient } from '@supabase/supabase-js';


// Initialize database client
const supabaseUrl = 'https://xkztoicouxpnqgbuyxwq.databasepad.com';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6IjQ4OGQ2OTYwLWI0ZGYtNDJmNi05ZWYxLWE2NGJkNmU0OTVhYyJ9.eyJwcm9qZWN0SWQiOiJ4a3p0b2ljb3V4cG5xZ2J1eXh3cSIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzcwOTEyNjU5LCJleHAiOjIwODYyNzI2NTksImlzcyI6ImZhbW91cy5kYXRhYmFzZXBhZCIsImF1ZCI6ImZhbW91cy5jbGllbnRzIn0.5Q6iAhhDlTq1mft9Xi70E15fH5PeQpuLJ-6XZ3QGn90';
const supabase = createClient(supabaseUrl, supabaseKey);


export { supabase };