-- Fix: Only update email_confirmed_at, not confirmed_at
UPDATE auth.users 
SET email_confirmed_at = NOW()
WHERE email_confirmed_at IS NULL;

-- Note: You also need to disable email confirmation in Supabase Dashboard:
-- 1. Go to Authentication > Settings
-- 2. Turn OFF "Enable email confirmations"
-- 3. Save the settings

-- This will ensure new users don't need email confirmation
