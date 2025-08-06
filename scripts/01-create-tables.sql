-- Users table
CREATE TABLE IF NOT EXISTS users (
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

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  task_type VARCHAR(50) NOT NULL, -- 'survey', 'ad_view', 'social_follow', 'app_download', 'daily_signin'
  reward_amount DECIMAL(10,2) NOT NULL,
  external_url VARCHAR(500),
  image_url VARCHAR(500),
  is_active BOOLEAN DEFAULT TRUE,
  max_completions INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW()
);

-- User task completions
CREATE TABLE IF NOT EXISTS user_task_completions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  completed_at TIMESTAMP DEFAULT NOW(),
  reward_earned DECIMAL(10,2) NOT NULL,
  UNIQUE(user_id, task_id)
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL, -- 'earning', 'withdrawal', 'deposit', 'referral_bonus', 'daily_reward'
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'completed', -- 'pending', 'completed', 'rejected'
  description TEXT,
  utr_number VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Withdrawal requests
CREATE TABLE IF NOT EXISTS withdrawal_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  upi_id VARCHAR(100) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  admin_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);

-- Daily rewards
CREATE TABLE IF NOT EXISTS daily_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  day_number INTEGER NOT NULL,
  reward_amount DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

-- Spin wheel rewards
CREATE TABLE IF NOT EXISTS spin_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reward_type VARCHAR(50) NOT NULL, -- 'coins', 'bonus_multiplier'
  reward_value DECIMAL(10,2) NOT NULL,
  probability DECIMAL(5,2) NOT NULL, -- percentage
  is_active BOOLEAN DEFAULT TRUE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);
CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_task_completions_user_id ON user_task_completions(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_status ON withdrawal_requests(status);
