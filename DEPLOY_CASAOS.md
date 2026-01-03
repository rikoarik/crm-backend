# Panduan Deployment ke CasaOS

Panduan ini menjelaskan cara men-deploy aplikasi CRM Backend ke CasaOS.

## Metode 1: Menggunakan CasaOS Custom Install (UI)

Jika Anda ingin menginstall langsung dari dashboard CasaOS:

1. **Build Image terlebih dahulu** (atau gunakan image yang sudah di-push ke Docker Hub).
   Karena ini project lokal, Anda perlu build image di mesin CasaOS atau transfer image-nya.
   
   ```bash
   # Di terminal project
   docker build -t crm-backend:latest .
   ```

2. **Buka CasaOS Dashboard**
3. Klik tombol **+** (Install a customized app)
4. Isi form sebagai berikut:
   - **Docker Image**: `crm-backend:latest` (atau nama image Anda)
   - **Title**: CRM Backend
   - **Web UI Port**: `3001`
   - **Environment Variables**: Tambahkan satu per satu:
     - `SUPABASE_URL`: (Isi dengan URL Supabase Anda)
     - `SUPABASE_KEY`: (Isi dengan Anon Key)
     - `SUPABASE_SERVICE_ROLE_KEY`: (Isi dengan Service Role Key)
     - `JWT_SECRET`: (Isi bebas/rahasia untuk token)
     - `CORS_ORIGIN`: `*` (atau domain frontend)

## Metode 2: Menggunakan Docker Compose (Recommended)

Jika Anda memiliki akses terminal/SSH ke mesin CasaOS:

1. **Upload File**
   Upload folder `backend` ini ke mesin CasaOS.

2. **Setup Environment**
   Buat file `.env` di dalam folder tersebut (copy dari `.env` local Anda), atau edit `docker-compose.yml` langsung.

3. **Jalankan Command**
   Buka terminal di folder tersebut dan jalankan:
   
   ```bash
   docker compose up -d --build
   ```

4. **Verifikasi**
   - Cek logs: `docker compose logs -f`
   - Buka di browser: `http://<IP-CASAOS>:3001/api/docs`

## Konfigurasi Penting

- **Port**: Defaultnya adalah `3001`. Pastikan port ini tidak bentrok di CasaOS.
- **Supabase**: Pastikan URL dan Key benar agar koneksi database berhasil.
- **Service Role Key**: Dibutuhkan untuk manajemen user (admin features).
