# Database Connection Guide

## Supabase Connection Methods

Ada 2 cara untuk connect ke Supabase:

### 1. REST API (Current Setup - Recommended)
Menggunakan Supabase JS Client dengan REST API. Ini yang kita pakai sekarang.

**Environment Variables:**
```env
SUPABASE_URL=https://rztdxvfhksodmqtioajb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

**Keuntungan:**
- Mudah digunakan
- Auto-handle authentication
- Built-in security (RLS)
- No direct database access needed

### 2. Direct PostgreSQL Connection
Menggunakan PostgreSQL connection string untuk direct database access.

**Environment Variables:**
```env
# Connection pooling (for application)
DATABASE_URL="postgresql://postgres.rztdxvfhksodmqtioajb:[YOUR-PASSWORD]@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct connection (for migrations)
DIRECT_URL="postgresql://postgres.rztdxvfhksodmqtioajb:[YOUR-PASSWORD]@aws-1-ap-southeast-2.pooler.supabase.com:5432/postgres"
```

**Catatan:**
- Ganti `[YOUR-PASSWORD]` dengan database password Anda
- Password bisa ditemukan di Supabase Dashboard → Settings → Database → Database Password

## Current Setup

Kita menggunakan **Method 1 (REST API)** karena:
- Lebih aman (tidak perlu expose database password)
- Lebih mudah untuk development
- Auto-handle Row Level Security (RLS)
- Built-in authentication

## Getting Service Role Key

1. Buka Supabase Dashboard: https://supabase.com/dashboard
2. Pilih project: `rztdxvfhksodmqtioajb`
3. Settings → API
4. Salin **"service_role"** key (bukan "anon" atau "publishable")
5. Paste ke `backend/.env` sebagai `SUPABASE_SERVICE_ROLE_KEY`

## Testing Connection

```bash
cd backend
npm run test:db
```

## Migration

Untuk run migrations, gunakan Supabase SQL Editor:
1. Buka Supabase Dashboard
2. SQL Editor
3. Copy paste isi dari `backend/src/database/migrations.sql`
4. Run query

