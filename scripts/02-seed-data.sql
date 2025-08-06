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
