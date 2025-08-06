-- Create membership requests table for online payment verification
CREATE TABLE IF NOT EXISTS membership_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'online',
  utr_number VARCHAR(100) NOT NULL,
  payment_screenshot_url VARCHAR(500),
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  admin_notes TEXT,
  admin_id VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);

-- Fix admin user record to ensure it exists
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

-- Create payment QR codes table
CREATE TABLE IF NOT EXISTS payment_qr_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  payment_method VARCHAR(50) NOT NULL, -- 'upi', 'paytm', 'gpay', 'phonepe'
  qr_code_url VARCHAR(500) NOT NULL,
  upi_id VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Insert sample QR codes (you can update these with real QR codes)
INSERT INTO payment_qr_codes (payment_method, qr_code_url, upi_id) VALUES
('upi', '/placeholder.svg?height=200&width=200&text=UPI+QR+Code', 'earnmax@upi'),
('paytm', '/placeholder.svg?height=200&width=200&text=Paytm+QR+Code', 'earnmax@paytm'),
('gpay', '/placeholder.svg?height=200&width=200&text=GPay+QR+Code', 'earnmax@gpay'),
('phonepe', '/placeholder.svg?height=200&width=200&text=PhonePe+QR+Code', 'earnmax@phonepe')
ON CONFLICT DO NOTHING;
