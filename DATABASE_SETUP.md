# Database Setup Guide

## Connection Methods

Ada 2 cara untuk connect ke Supabase:

### 1. REST API (Current Setup - Recommended) ✅
Kita menggunakan **Supabase REST API** dengan Supabase JS Client.

**Environment Variables di `backend/.env`:**
```env
SUPABASE_URL=https://rztdxvfhksodmqtioajb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

**Cara mendapatkan SERVICE_ROLE_KEY:**
1. Buka: https://supabase.com/dashboard
2. Pilih project: `rztdxvfhksodmqtioajb`
3. Settings → **API**
4. Salin **"service_role"** key (bukan "anon" atau "publishable")
5. Key biasanya panjang (200+ karakter), dimulai dengan `eyJ...`

**Keuntungan:**
- ✅ Lebih aman (tidak perlu expose database password)
- ✅ Auto-handle Row Level Security (RLS)
- ✅ Built-in authentication
- ✅ Mudah untuk development

### 2. Direct PostgreSQL Connection
Connection string yang Anda berikan adalah untuk **direct PostgreSQL access**.

**Environment Variables:**
```env
# Connection pooling (for application)
DATABASE_URL="postgresql://postgres.rztdxvfhksodmqtioajb:[YOUR-PASSWORD]@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct connection (for migrations)
DIRECT_URL="postgresql://postgres.rztdxvfhksodmqtioajb:[YOUR-PASSWORD]@aws-1-ap-southeast-2.pooler.supabase.com:5432/postgres"
```

**Cara mendapatkan Database Password:**
1. Buka Supabase Dashboard
2. Settings → **Database**
3. Scroll ke "Database Password"
4. Jika belum set, klik "Reset Database Password"
5. Copy password dan ganti `[YOUR-PASSWORD]` di connection string

**Catatan:**
- Direct PostgreSQL connection memerlukan library seperti `pg` atau `typeorm`
- Perlu setup connection pooling
- Lebih kompleks untuk setup

## Current Status

✅ **Kita menggunakan Method 1 (REST API)**

❌ **Error saat ini:** "Invalid API key"
- SERVICE_ROLE_KEY di `.env` masih placeholder atau tidak valid
- Perlu diganti dengan SERVICE_ROLE_KEY yang benar dari Supabase Dashboard

## Setup Steps

### Step 1: Get SERVICE_ROLE_KEY
1. Login ke Supabase Dashboard
2. Pilih project
3. Settings → API
4. Copy "service_role" key

### Step 2: Update backend/.env
```env
SUPABASE_URL=https://rztdxvfhksodmqtioajb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  # Paste key di sini
```

### Step 3: Run Database Migrations
1. Buka Supabase Dashboard
2. SQL Editor
3. Copy paste isi dari `backend/src/database/migrations.sql`
4. Run query

### Step 4: Test Connection
```bash
cd backend
npm run test:db
```

## Migration SQL

File migration ada di: `backend/src/database/migrations.sql`

Tables yang dibuat:
- `provinces` - 34 provinsi Indonesia
- `users` - User management dengan role & province
- `leads` - Leads dengan province_id

## Troubleshooting

### "Invalid API key"
- Pastikan SERVICE_ROLE_KEY sudah di-copy dengan benar (full length)
- Pastikan tidak ada spasi atau newline di key
- Pastikan menggunakan "service_role" key, bukan "anon" atau "publishable"

### "Table does not exist"
- Run migration SQL di Supabase SQL Editor
- Check apakah tables sudah dibuat di Supabase Dashboard → Table Editor

### Connection refused
- Check SUPABASE_URL sudah benar
- Check internet connection
- Check Supabase project status

