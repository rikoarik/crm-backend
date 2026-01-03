# Cara Mendapatkan Service Role Key dari Supabase

## Langkah-langkah:

### 1. Login ke Supabase Dashboard
- Buka: https://supabase.com/dashboard
- Login dengan akun Anda

### 2. Pilih Project
- Pilih project: `rztdxvfhksodmqtioajb`
- Atau project yang sesuai dengan SUPABASE_URL Anda

### 3. Buka Settings → API
- Di sidebar kiri, klik **"Settings"** (ikon gear ⚙️)
- Pilih **"API"** dari menu Settings

### 4. Cari "service_role" Key
- Scroll ke bagian **"Project API keys"**
- Anda akan melihat beberapa keys:
  - **anon** `public` - Public key (untuk frontend)
  - **service_role** `secret` - Service Role Key (untuk backend) ⭐ **INI YANG DIPERLUKAN**

### 5. Copy Service Role Key
- Klik tombol **"Reveal"** atau **"Copy"** di sebelah "service_role" key
- Key biasanya sangat panjang (200+ karakter)
- Dimulai dengan `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### 6. Paste ke backend/.env
- Buka file `backend/.env`
- Ganti `your_service_role_key_here` dengan key yang sudah di-copy
- Pastikan tidak ada spasi atau newline di awal/akhir key

## Contoh Format .env:

```env
SUPABASE_URL=https://rztdxvfhksodmqtioajb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ6dGR4dmZoa3NvZG1xdGlvYWpiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTY5ODc2NTQzMiwiZXhwIjoyMDE0MzQxNDMyfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

## ⚠️ PENTING:

1. **JANGAN** share Service Role Key ke publik
2. **JANGAN** commit ke git (sudah di .gitignore)
3. Service Role Key memiliki akses penuh ke database (bypass RLS)
4. Hanya gunakan di backend, jangan di frontend

## Visual Guide:

```
Supabase Dashboard
├── Project: rztdxvfhksodmqtioajb
├── Settings ⚙️
│   ├── General
│   ├── API ⭐ ← KLIK DI SINI
│   │   └── Project API keys
│   │       ├── anon public (untuk frontend)
│   │       └── service_role secret ⭐ ← INI YANG DIPERLUKAN
│   ├── Database
│   └── ...
```

## Setelah Copy Key:

1. Update `backend/.env` dengan key yang benar
2. Test koneksi:
   ```bash
   cd backend
   npm run test:db
   ```
3. Jika berhasil, akan muncul:
   ```
   ✅ Connection successful!
   ✅ Table 'users' exists
   ✅ Table 'provinces' exists
   ✅ Table 'leads' exists
   ```

