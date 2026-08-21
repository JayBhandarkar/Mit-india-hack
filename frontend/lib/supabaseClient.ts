import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://erinxumchwymwyidsfeg.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyaW54dW1jaHd5bXd5aWRzZmVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyOTQyOTksImV4cCI6MjEwMjg3MDI5OX0.mzXU9F_xFGweSa2uBK32UsLW4YIS5RADQItb05sEvyk';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  }
});
