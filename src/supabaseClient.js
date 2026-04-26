import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://qnjhvdodhtgbewbsimjj.supabase.co';
// PLEASE UPDATE THIS KEY with your NEW Project's "anon public" key from Settings > API
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFuamh2ZG9kaHRnYmV3YnNpbWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY1OTc1MTcsImV4cCI6MjA5MjE3MzUxN30.7754H6SG9UaxS61cggIsso6DZ6Bv_gh-_tHEOv3Ldvc';

export const supabase = createClient(supabaseUrl, supabaseKey);
