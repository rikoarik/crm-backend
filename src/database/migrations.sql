-- Drop and recreate provinces table with TEXT id (if exists with UUID)
DO $$ 
BEGIN
  -- Drop table if exists (will recreate with correct schema)
  DROP TABLE IF EXISTS provinces CASCADE;
END $$;

-- Create provinces table with TEXT id (using code as id)
CREATE TABLE provinces (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  province_id TEXT REFERENCES provinces(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create leads table if not exists
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  city TEXT,
  category TEXT,
  address TEXT,
  phone TEXT,
  rating TEXT,
  website TEXT,
  status TEXT NOT NULL DEFAULT 'New',
  province_id TEXT REFERENCES provinces(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Add or update province_id column in leads table
DO $$ 
BEGIN
  -- If column doesn't exist, add it
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'leads' AND column_name = 'province_id'
  ) THEN
    ALTER TABLE leads ADD COLUMN province_id TEXT REFERENCES provinces(id);
  -- If column exists but is UUID type, drop and recreate as TEXT
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'leads' 
    AND column_name = 'province_id'
    AND data_type = 'uuid'
  ) THEN
    -- Drop foreign key constraint first
    ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_province_id_fkey;
    -- Drop column
    ALTER TABLE leads DROP COLUMN province_id;
    -- Add column with correct type
    ALTER TABLE leads ADD COLUMN province_id TEXT REFERENCES provinces(id);
  END IF;
END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_users_province_id ON users(province_id);
CREATE INDEX IF NOT EXISTS idx_leads_province_id ON leads(province_id);
CREATE INDEX IF NOT EXISTS idx_provinces_code ON provinces(code);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_city ON leads(city);

-- Seed 34 Provinces of Indonesia
INSERT INTO provinces (id, code, name) VALUES
  ('11', '11', 'Aceh'),
  ('12', '12', 'Sumatera Utara'),
  ('13', '13', 'Sumatera Barat'),
  ('14', '14', 'Riau'),
  ('15', '15', 'Jambi'),
  ('16', '16', 'Sumatera Selatan'),
  ('17', '17', 'Bengkulu'),
  ('18', '18', 'Lampung'),
  ('19', '19', 'Kepulauan Bangka Belitung'),
  ('21', '21', 'Kepulauan Riau'),
  ('31', '31', 'DKI Jakarta'),
  ('32', '32', 'Jawa Barat'),
  ('33', '33', 'Jawa Tengah'),
  ('34', '34', 'DI Yogyakarta'),
  ('35', '35', 'Jawa Timur'),
  ('36', '36', 'Banten'),
  ('51', '51', 'Bali'),
  ('52', '52', 'Nusa Tenggara Barat'),
  ('53', '53', 'Nusa Tenggara Timur'),
  ('61', '61', 'Kalimantan Barat'),
  ('62', '62', 'Kalimantan Tengah'),
  ('63', '63', 'Kalimantan Selatan'),
  ('64', '64', 'Kalimantan Timur'),
  ('65', '65', 'Kalimantan Utara'),
  ('71', '71', 'Sulawesi Utara'),
  ('72', '72', 'Sulawesi Tengah'),
  ('73', '73', 'Sulawesi Selatan'),
  ('74', '74', 'Sulawesi Tenggara'),
  ('75', '75', 'Gorontalo'),
  ('76', '76', 'Sulawesi Barat'),
  ('81', '81', 'Maluku'),
  ('82', '82', 'Maluku Utara'),
  ('91', '91', 'Papua Barat'),
  ('94', '94', 'Papua')
ON CONFLICT (id) DO NOTHING;
