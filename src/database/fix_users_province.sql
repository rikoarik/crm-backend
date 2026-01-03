-- Fix users table province_id type
DO $$ 
BEGIN
  -- Check if province_id exists and is UUID
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' 
    AND column_name = 'province_id'
    AND data_type = 'uuid'
  ) THEN
    -- Drop constraint
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_province_id_fkey;
    
    -- Change column type
    -- Note: We clear the column because UUIDs can't be cast to our short codes directly easily
    -- and we don't have existing province assignments compatible with new codes anyway
    ALTER TABLE users ALTER COLUMN province_id TYPE TEXT USING NULL;
    
    -- Add constraint back
    ALTER TABLE users ADD CONSTRAINT users_province_id_fkey FOREIGN KEY (province_id) REFERENCES provinces(id);
  END IF;
END $$;
