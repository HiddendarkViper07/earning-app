-- Complete fix for email confirmation and admin access

-- 1. Fix email confirmation issue
UPDATE auth.users 
SET email_confirmed_at = NOW()
WHERE email_confirmed_at IS NULL;

-- 2. Create a proper admin user record (this will work even without Supabase auth)
INSERT INTO users (
  id, 
  email, 
  full_name, 
  phone, 
  referral_code, 
  wallet_balance, 
  total_earned, 
  is_member, 
  is_admin, 
  created_at
) VALUES (
  'admin-master-001', 
  'Adm7@gmail.com', 
  'Master Admin', 
  '+1234567890', 
  'ADMIN001', 
  0.00, 
  0.00, 
  true, 
  true, 
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  is_admin = true,
  email = 'Adm7@gmail.com',
  full_name = 'Master Admin';

-- 3. Ensure admin activity log table exists and can handle our admin ID
CREATE TABLE IF NOT EXISTS admin_activity_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id VARCHAR(50) NOT NULL, -- Changed to VARCHAR to handle our custom admin ID
  action VARCHAR(100) NOT NULL,
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);
