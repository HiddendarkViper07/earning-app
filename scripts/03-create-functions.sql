-- Function to update user wallet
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

-- Function to create admin user (run this to make yourself admin)
CREATE OR REPLACE FUNCTION make_user_admin(user_email TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE users 
  SET is_admin = TRUE
  WHERE email = user_email;
END;
$$ LANGUAGE plpgsql;
