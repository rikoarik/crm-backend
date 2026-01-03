# CRM Backend API

NestJS backend API for CRM application with Supabase integration, multi-wilayah (province-based) access control, and role-based authentication.

## Features

- ✅ Multi-wilayah system (34 provinces of Indonesia)
- ✅ Role-based access control (Superadmin, Admin)
- ✅ Province-based data filtering
- ✅ User management (Superadmin only)
- ✅ Leads management with province filtering
- ✅ Analytics with province filtering

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in your Supabase credentials:
```bash
cp .env.example .env
```

3. Update `.env` with your Supabase URL and keys:
```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
CORS_ORIGIN=http://localhost:3000
PORT=3001
```

4. Run database migrations:
   - Go to Supabase SQL Editor
   - Run the SQL from `src/database/migrations.sql`

5. Seed provinces data:
```bash
# After starting the server, call:
POST http://localhost:3001/api/provinces/seed
```

6. Run the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3001/api`

## Authentication

Currently using simple header-based authentication:
- Add header: `x-username: <username>` to requests
- For production, implement JWT tokens

## API Endpoints

### Provinces
- `GET /api/provinces` - Get all provinces
- `GET /api/provinces/:id` - Get province by ID
- `POST /api/provinces/seed` - Seed 34 provinces (one-time)

### Users (Superadmin only)
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user
- `PATCH /api/users/:id` - Update user
- `PATCH /api/users/:id/province` - Assign province to admin
- `DELETE /api/users/:id` - Delete user

### Auth
- `POST /api/auth/login` - Login (returns user with role & province)
- `GET /api/auth/me` - Get current user info

### Leads (Filtered by province for admin)
- `GET /api/leads` - Get all leads (admin: only their province, superadmin: all)
- `GET /api/leads/:id` - Get single lead
- `POST /api/leads` - Create lead (auto-assigns province for admin)
- `PATCH /api/leads/:id` - Update lead
- `PATCH /api/leads/:id/status` - Update lead status
- `DELETE /api/leads/:id` - Delete lead
- `GET /api/leads/stats` - Get statistics (filtered by province)
- `GET /api/leads/meta` - Get cities and categories (filtered by province)

### Analytics (Filtered by province for admin)
- `GET /api/analytics/cities` - City distribution
- `GET /api/analytics/categories` - Category distribution
- `GET /api/analytics/status` - Status distribution
- `GET /api/analytics/funnel` - Conversion funnel

## Role-Based Access

### Superadmin
- Can access all data (no province filtering)
- Can manage users (create, update, delete, assign provinces)
- Can see all leads from all provinces

### Admin
- Can only access data from their assigned province
- Cannot manage users
- Can only see leads from their province
- Auto-assigned province_id when creating leads

## Database Schema

See `src/database/migrations.sql` for complete schema.

Key tables:
- `provinces` - 34 provinces of Indonesia
- `users` - User accounts with roles and province assignments
- `leads` - Lead data with province_id

## Security Notes

1. **Password Hashing**: Uses bcrypt for password hashing
2. **Role Guards**: Endpoints protected with role-based guards
3. **Data Isolation**: Admin users can only access their province's data
4. **Authentication**: Currently header-based, should be upgraded to JWT in production

## Development

### Running Both Services

In separate terminals:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

## Production

```bash
npm run build
npm run start:prod
```
