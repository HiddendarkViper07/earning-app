-- Test connection and verify setup
-- Run this first to make sure everything is working

SELECT 'Database connection successful!' as status;

-- Check if tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
