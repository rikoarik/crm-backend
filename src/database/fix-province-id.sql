-- Fix province_id column type in leads table
-- This script will convert province_id from UUID to TEXT if needed

DO $$ 
BEGIN
  -- Check if province_id column exists and is UUID type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'leads' 
    AND column_name = 'province_id'
    AND data_type = 'uuid'
  ) THEN
    -- Drop foreign key constraint first
    ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_province_id_fkey;
    
    -- Drop the UUID column
    ALTER TABLE leads DROP COLUMN province_id;
    
    -- Add column with correct TEXT type
    ALTER TABLE leads ADD COLUMN province_id TEXT REFERENCES provinces(id);
    
    RAISE NOTICE 'province_id column converted from UUID to TEXT';
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'leads' AND column_name = 'province_id'
  ) THEN
    -- Column doesn't exist, add it
    ALTER TABLE leads ADD COLUMN province_id TEXT REFERENCES provinces(id);
    RAISE NOTICE 'province_id column added as TEXT';
  ELSE
    RAISE NOTICE 'province_id column already exists with correct type (TEXT)';
  END IF;
END $$;

