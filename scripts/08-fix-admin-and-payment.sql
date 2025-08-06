-- Ensure admin user exists with exact credentials
DELETE FROM users WHERE email = 'Adm7@gmail.com';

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
  'adm7@gmail.com', 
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

-- Update payment QR codes with real UPI details
DELETE FROM payment_qr_codes;

INSERT INTO payment_qr_codes (payment_method, qr_code_url, upi_id, is_active) VALUES
('upi', '/placeholder.svg?height=300&width=300&text=Scan+to+Pay+₹100', 'earnmax@paytm', true),
('paytm', '/placeholder.svg?height=300&width=300&text=Paytm+QR+₹100', 'earnmax@paytm', true),
('gpay', '/placeholder.svg?height=300&width=300&text=GPay+QR+₹100', 'earnmax@gpay', true),
('phonepe', '/placeholder.svg?height=300&width=300&text=PhonePe+QR+₹100', 'earnmax@phonepe', true);

-- Create auth user for admin (this ensures Supabase auth works)
-- Note: You'll need to create this user in Supabase Auth dashboard with email: Adm7@gmail.com and password: Adm2628
