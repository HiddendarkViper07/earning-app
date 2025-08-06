-- Create admin user with default credentials
-- Email: admin@earnmax.com
-- Password: Admin@123

-- First, let's create the admin user in the auth system
-- You'll need to run this after setting up the user through Supabase Auth

-- Update the user to be admin after they register
UPDATE users 
SET is_admin = TRUE 
WHERE email = 'admin@earnmax.com';

-- Create admin settings table
CREATE TABLE IF NOT EXISTS admin_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert default admin settings
INSERT INTO admin_settings (setting_key, setting_value) VALUES
('min_withdrawal_amount', '200'),
('referral_bonus', '100'),
('daily_spin_enabled', 'true'),
('maintenance_mode', 'false');

-- Create admin activity log
CREATE TABLE IF NOT EXISTS admin_activity_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID REFERENCES users(id) ON DELETE CASCADE,
  action VARCHAR(100) NOT NULL,
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Update daily rewards table to track individual user claims
CREATE TABLE IF NOT EXISTS user_daily_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  reward_date DATE NOT NULL,
  day_number INTEGER NOT NULL,
  reward_amount DECIMAL(10,2) NOT NULL,
  claimed_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, reward_date)
);

-- Update withdrawal requests to include more details
ALTER TABLE withdrawal_requests 
ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS account_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS ifsc_code VARCHAR(20),
ADD COLUMN IF NOT EXISTS admin_id UUID REFERENCES users(id);
