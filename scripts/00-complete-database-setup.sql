-- Complete Database Setup for EarnMax App
-- Run this in your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist (for fresh setup)
DROP TABLE IF EXISTS admin_activity_log CASCADE;
DROP TABLE IF EXISTS user_daily_rewards CASCADE;
DROP TABLE IF EXISTS membership_requests CASCADE;
DROP TABLE IF EXISTS payment_qr_codes CASCADE;
DROP TABLE IF EXISTS user_task_completions CASCADE;
DROP TABLE IF EXISTS withdrawal_requests CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS spin_rewards CASCADE;
DROP TABLE IF EXISTS daily_rewards CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS admin_settings CASCADE;

-- Create users table
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  referral_code VARCHAR(10) UNIQUE NOT NULL,
  referred_by VARCHAR(10),
  wallet_balance DECIMAL(10,2) DEFAULT 0.00,
  total_earned DECIMAL(10,2) DEFAULT 0.00,
  is_member BOOLEAN DEFAULT FALSE,
  membership_expires_at TIMESTAMP,
  daily_spin_used BOOLEAN DEFAULT FALSE,
  last_daily_signin DATE,
  signin_streak INTEGER DEFAULT 0,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create tasks table
CREATE TABLE tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  task_type VARCHAR(50) NOT NULL,
  reward_amount DECIMAL(10,2) NOT NULL,
  external_url VARCHAR(500),
  image_url VARCHAR(500),
  is_active BOOLEAN DEFAULT TRUE,
  max_completions INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create user task completions
CREATE TABLE user_task_completions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  completed_at TIMESTAMP DEFAULT NOW(),
  reward_earned DECIMAL(10,2) NOT NULL,
  UNIQUE(user_id, task_id)
);

-- Create transactions table
CREATE TABLE transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'completed',
  description TEXT,
  utr_number VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create withdrawal requests
CREATE TABLE withdrawal_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  upi_id VARCHAR(100) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  admin_notes TEXT,
  bank_name VARCHAR(100),
  account_number VARCHAR(50),
  ifsc_code VARCHAR(20),
  admin_id UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);

-- Create daily rewards
CREATE TABLE daily_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  day_number INTEGER NOT NULL,
  reward_amount DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

-- Create spin wheel rewards
CREATE TABLE spin_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reward_type VARCHAR(50) NOT NULL,
  reward_value DECIMAL(10,2) NOT NULL,
  probability DECIMAL(5,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

-- Create user daily rewards tracking
CREATE TABLE user_daily_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  reward_date DATE NOT NULL,
  day_number INTEGER NOT NULL,
  reward_amount DECIMAL(10,2) NOT NULL,
  claimed_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, reward_date)
);

-- Create membership requests table
CREATE TABLE membership_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'online',
  utr_number VARCHAR(100) NOT NULL,
  payment_screenshot_url VARCHAR(500),
  status VARCHAR(20) DEFAULT 'pending',
  admin_notes TEXT,
  admin_id VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);

-- Create payment QR codes table
CREATE TABLE payment_qr_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  payment_method VARCHAR(50) NOT NULL,
  qr_code_url VARCHAR(500) NOT NULL,
  upi_id VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create admin settings
CREATE TABLE admin_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create admin activity log
CREATE TABLE admin_activity_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id VARCHAR(50) NOT NULL,
  action VARCHAR(100) NOT NULL,
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_users_referral_code ON users(referral_code);
CREATE INDEX idx_users_referred_by ON users(referred_by);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_user_task_completions_user_id ON user_task_completions(user_id);
CREATE INDEX idx_withdrawal_requests_status ON withdrawal_requests(status);
CREATE INDEX idx_membership_requests_status ON membership_requests(status);
CREATE INDEX idx_membership_requests_user_id ON membership_requests(user_id);

-- Insert admin user with your specified credentials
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
  created_at,
  updated_at
) VALUES (
  'admin-master-001', 
  'admin1@gmail.com', 
  'Master Admin', 
  '+1234567890', 
  'ADMIN001', 
  0.00, 
  0.00, 
  true, 
  true, 
  NOW(),
  NOW()
);

-- Insert default tasks
INSERT INTO tasks (title, description, task_type, reward_amount, external_url, image_url) VALUES
('Complete Survey', 'Answer a quick 5-minute survey', 'survey', 25.00, 'https://example.com/survey', '/placeholder.svg?height=100&width=100&text=Survey'),
('Watch Advertisement', 'Watch a 30-second video ad', 'ad_view', 5.00, 'https://example.com/ad', '/placeholder.svg?height=100&width=100&text=Ad'),
('Follow on Instagram', 'Follow our Instagram account', 'social_follow', 15.00, 'https://instagram.com/example', '/placeholder.svg?height=100&width=100&text=Instagram'),
('Download App', 'Download and install partner app', 'app_download', 50.00, 'https://play.google.com/store', '/placeholder.svg?height=100&width=100&text=App'),
('Daily Sign-in', 'Sign in daily to earn rewards', 'daily_signin', 10.00, NULL, '/placeholder.svg?height=100&width=100&text=Daily');

-- Insert daily rewards
INSERT INTO daily_rewards (day_number, reward_amount) VALUES
(1, 10.00), (2, 15.00), (3, 20.00), (4, 25.00), (5, 30.00), (6, 35.00), (7, 50.00);

-- Insert spin wheel rewards
INSERT INTO spin_rewards (reward_type, reward_value, probability) VALUES
('coins', 5.00, 30.00),
('coins', 10.00, 25.00),
('coins', 25.00, 20.00),
('coins', 50.00, 15.00),
('coins', 100.00, 8.00),
('bonus_multiplier', 2.00, 2.00);

-- Insert payment QR codes
INSERT INTO payment_qr_codes (payment_method, qr_code_url, upi_id, is_active) VALUES
('upi', '/placeholder.svg?height=300&width=300&text=UPI+QR+Code+₹100', 'earnmax@paytm', true),
('paytm', '/placeholder.svg?height=300&width=300&text=Paytm+QR+Code+₹100', 'earnmax@paytm', true),
('gpay', '/placeholder.svg?height=300&width=300&text=GPay+QR+Code+₹100', 'earnmax@gpay', true),
('phonepe', '/placeholder.svg?height=300&width=300&text=PhonePe+QR+Code+₹100', 'earnmax@phonepe', true);

-- Insert default admin settings
INSERT INTO admin_settings (setting_key, setting_value) VALUES
('min_withdrawal_amount', '200'),
('referral_bonus', '100'),
('daily_spin_enabled', 'true'),
('maintenance_mode', 'false'),
('membership_price', '100');

-- Create function to update user wallet
CREATE OR REPLACE FUNCTION update_user_wallet(user_id UUID, amount DECIMAL)
RETURNS VOID AS $$
BEGIN
  UPDATE users 
  SET 
    wallet_balance = wallet_balance + amount,
    total_earned = total_earned + CASE WHEN amount > 0 THEN amount ELSE 0 END,
    updated_at = NOW()
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security (RLS) for all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE spin_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_daily_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_activity_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for public access (you can modify these based on your security needs)
-- Users table policies
CREATE POLICY "Users can view own data" ON users FOR SELECT USING (true);
CREATE POLICY "Users can insert own data" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own data" ON users FOR UPDATE USING (true);

-- Tasks table policies
CREATE POLICY "Anyone can view active tasks" ON tasks FOR SELECT USING (is_active = true);

-- User task completions policies
CREATE POLICY "Users can view own completions" ON user_task_completions FOR SELECT USING (true);
CREATE POLICY "Users can insert own completions" ON user_task_completions FOR INSERT WITH CHECK (true);

-- Transactions policies
CREATE POLICY "Users can view own transactions" ON transactions FOR SELECT USING (true);
CREATE POLICY "Users can insert own transactions" ON transactions FOR INSERT WITH CHECK (true);

-- Withdrawal requests policies
CREATE POLICY "Users can view own withdrawals" ON withdrawal_requests FOR SELECT USING (true);
CREATE POLICY "Users can insert own withdrawals" ON withdrawal_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own withdrawals" ON withdrawal_requests FOR UPDATE USING (true);

-- Daily rewards policies
CREATE POLICY "Anyone can view daily rewards" ON daily_rewards FOR SELECT USING (is_active = true);

-- Spin rewards policies
CREATE POLICY "Anyone can view spin rewards" ON spin_rewards FOR SELECT USING (is_active = true);

-- User daily rewards policies
CREATE POLICY "Users can view own daily rewards" ON user_daily_rewards FOR SELECT USING (true);
CREATE POLICY "Users can insert own daily rewards" ON user_daily_rewards FOR INSERT WITH CHECK (true);

-- Membership requests policies
CREATE POLICY "Users can view own membership requests" ON membership_requests FOR SELECT USING (true);
CREATE POLICY "Users can insert own membership requests" ON membership_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own membership requests" ON membership_requests FOR UPDATE USING (true);

-- Payment QR codes policies
CREATE POLICY "Anyone can view active QR codes" ON payment_qr_codes FOR SELECT USING (is_active = true);

-- Admin settings policies
CREATE POLICY "Anyone can view admin settings" ON admin_settings FOR SELECT USING (true);

-- Admin activity log policies
CREATE POLICY "Anyone can insert admin logs" ON admin_activity_log FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view admin logs" ON admin_activity_log FOR SELECT USING (true);
