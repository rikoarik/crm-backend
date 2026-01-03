# Cara Run Database Migration

## Status Saat Ini
✅ Service Role Key sudah di-update  
✅ Koneksi ke Supabase berhasil  
✅ Tables sudah dibuat (migration complete)

## Langkah-langkah Run Migration:

### 1. Buka Supabase Dashboard
- Login ke: https://supabase.com/dashboard
- Pilih project: `rztdxvfhksodmqtioajb`

### 2. Buka SQL Editor
- Di sidebar kiri, klik **"SQL Editor"** (ikon database 📊)
- Atau langsung ke: https://supabase.com/dashboard/project/rztdxvfhksodmqtioajb/sql/new

### 3. Copy Migration SQL
Copy semua isi dari file `backend/src/database/migrations.sql`:

```sql
-- Create provinces table
CREATE TABLE IF NOT EXISTS provinces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
  province_id UUID REFERENCES provinces(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Add province_id to leads table if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'leads' AND column_name = 'province_id'
  ) THEN
    ALTER TABLE leads ADD COLUMN province_id UUID REFERENCES provinces(id);
  END IF;
END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_users_province_id ON users(province_id);
CREATE INDEX IF NOT EXISTS idx_leads_province_id ON leads(province_id);
CREATE INDEX IF NOT EXISTS idx_provinces_code ON provinces(code);
```

### 4. Paste dan Run
- Paste SQL di SQL Editor
- Klik tombol **"Run"** atau tekan `Ctrl+Enter`
- Tunggu sampai selesai (biasanya < 1 detik)

### 5. Verify Tables Created
- Buka **"Table Editor"** di sidebar
- Pastikan ada 3 tables:
  - ✅ `provinces`
  - ✅ `users`
  - ✅ `leads`

### 6. Test Connection Lagi
```bash
cd backend
npm run test:db
```

Seharusnya sekarang akan muncul:
```
✅ Connection successful!
✅ Table 'users' exists
✅ Table 'provinces' exists
✅ Table 'leads' exists
```

## Catatan Penting:

1. **Jika table `leads` sudah ada:**
   - Migration akan otomatis menambahkan kolom `province_id` jika belum ada
   - Data existing tidak akan terhapus

2. **Jika table `leads` belum ada:**
   - Anda perlu membuat table `leads` terlebih dahulu
   - Atau migration akan otomatis menambahkan kolom saat table dibuat

3. **Setelah migration:**
   - Tables akan kosong (0 records)
   - Anda bisa seed provinces dengan endpoint: `POST /api/provinces/seed`
   - Atau create user pertama via API

## Quick Migration (Copy-Paste Ready):

File lengkap ada di: `backend/src/database/migrations.sql`

