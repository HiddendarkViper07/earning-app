-- Enhanced admin setup with more comprehensive features
-- Run this after the main database setup

-- Add more columns to tasks table for better management
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'general';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS difficulty_level VARCHAR(20) DEFAULT 'easy';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_time INTEGER DEFAULT 5; -- in minutes
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 1;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS admin_notes TEXT;

-- Add more columns to users table for better tracking
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS login_count INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS registration_ip VARCHAR(45);

-- Create comprehensive admin settings
INSERT INTO admin_settings (setting_key, setting_value) VALUES
('app_name', 'EarnMax'),
('app_version', '1.0.0'),
('maintenance_mode', 'false'),
('registration_enabled', 'true'),
('min_withdrawal_amount', '200'),
('max_withdrawal_amount', '10000'),
('referral_bonus_amount', '100'),
('membership_price', '100'),
('daily_spin_enabled', 'true'),
('max_daily_tasks', '10'),
('task_cooldown_hours', '24'),
('support_email', 'support@earnmax.com'),
('support_phone', '+91-9876543210')
ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value;

-- Create system notifications table
CREATE TABLE IF NOT EXISTS system_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'info', -- 'info', 'warning', 'success', 'error'
  target_audience VARCHAR(50) DEFAULT 'all', -- 'all', 'members', 'free_users', 'admins'
  is_active BOOLEAN DEFAULT TRUE,
  created_by VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP
);

-- Create user activity log
CREATE TABLE IF NOT EXISTS user_activity_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  activity_type VARCHAR(100) NOT NULL,
  description TEXT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Insert sample notifications
INSERT INTO system_notifications (title, message, type, target_audience, created_by) VALUES
('Welcome to EarnMax!', 'Start earning money by completing simple tasks. Upgrade to premium for 2x rewards!', 'success', 'all', 'admin-master-001'),
('Premium Membership Available', 'Upgrade to premium membership for just ₹100 and get lifetime 2x rewards on all tasks!', 'info', 'free_users', 'admin-master-001');

-- Update admin user to ensure it exists with correct credentials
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
  status,
  created_at,
  updated_at
) VALUES (
  'admin-master-001', 
  'admin1@gmail.com', 
  'Master Admin', 
  '+91-9876543210', 
  'ADMIN001', 
  0.00, 
  0.00, 
  true, 
  true, 
  'active',
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  email = 'admin1@gmail.com',
  is_admin = true,
  status = 'active',
  updated_at = NOW();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_last_login ON users(last_login);
CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks(category);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_system_notifications_active ON system_notifications(is_active);
CREATE INDEX IF NOT EXISTS idx_user_activity_log_user_id ON user_activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_log_created_at ON user_activity_log(created_at);

-- Enable RLS for new tables
ALTER TABLE system_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activity_log ENABLE ROW LEVEL SECURITY;

-- Create policies for new tables
CREATE POLICY "Anyone can view active notifications" ON system_notifications FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can insert notifications" ON system_notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update notifications" ON system_notifications FOR UPDATE USING (true);

CREATE POLICY "Users can view own activity" ON user_activity_log FOR SELECT USING (true);
CREATE POLICY "Anyone can insert activity logs" ON user_activity_log FOR INSERT WITH CHECK (true);
