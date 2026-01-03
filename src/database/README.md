# Database Migrations

## Setup Database

1. Run the migration SQL file in your Supabase SQL Editor:
   - File: `migrations.sql`
   - This will create:
     - `provinces` table
     - `users` table
     - Add `province_id` column to `leads` table
     - Create necessary indexes

2. Seed provinces data:
   - Call `POST /api/provinces/seed` endpoint
   - Or run the seed function manually

## Tables

### provinces
- Stores all 34 provinces of Indonesia
- Fields: id, code, name, created_at

### users
- Stores user accounts with roles and province assignments
- Fields: id, username, email, password_hash, role, province_id, is_active, created_at, updated_at

### leads (updated)
- Now includes `province_id` to link leads to provinces
- Admin users can only see leads in their assigned province
- Superadmin can see all leads

