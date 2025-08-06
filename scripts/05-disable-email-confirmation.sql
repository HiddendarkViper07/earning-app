-- Disable email confirmation in Supabase Auth settings
-- This needs to be done in the Supabase dashboard under Authentication > Settings

-- Update auth.users to confirm all existing unconfirmed users (if any)
UPDATE auth.users 
SET email_confirmed_at = NOW(), 
    confirmed_at = NOW()
WHERE email_confirmed_at IS NULL;

-- Note: You also need to disable email confirmation in Supabase Dashboard:
-- 1. Go to Authentication > Settings
-- 2. Turn OFF "Enable email confirmations"
-- 3. Save the settings

-- This will ensure new users don't need email confirmation
