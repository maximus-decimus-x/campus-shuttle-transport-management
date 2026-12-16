# Campus Shuttle Transport Management System — Backend API

A layered REST API built with **Node.js, Express, TypeScript, PostgreSQL, Zod, Argon2 and JWT**. It targets the tables in the supplied `CAMPUS_SHUTTLE.sql` database dump.

## Requirements

- Node.js 20+
- PostgreSQL 18 or a compatible hosted PostgreSQL service (the supplied dump was created by PostgreSQL 18.7)
- npm

## 1. Create and restore the database

Create a database, for example `campus_shuttle`, then restore the supplied dump:

```bash
createdb campus_shuttle
psql -d campus_shuttle -f "CAMPUS SHUTTLE.sql"
```

The dump creates the schema `CAMPUS_SHUTTLE_MANAGEMENT`. It contains 17 application tables. The original `users` table does **not** contain a password field, so run the API migration after restoring it:

```bash
psql -d campus_shuttle -f database/schema-migration.sql
```

If you are using a hosted PostgreSQL provider, run the dump and migration through its SQL editor or `psql` connection string. Use a database role with permission to alter the schema and create tables.

### Database migration note

The SQL dump's `bookings.trip_passid` and `trip_passenger.bookingid` form a circular, non-null foreign-key dependency. The migration intentionally removes the reverse `bookings.trip_passid` foreign key and makes that pointer nullable. The supported creation sequence is: create a booking, then create its trip-passenger rows. The legacy `bookings.trip_passid` column remains nullable for compatibility and is not written by this API. Do not skip the migration.

## 2. Configure environment variables

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Edit `.env`:

- `DATABASE_URL`: PostgreSQL connection string
- `DB_SSL`: set to `true` if your provider requires TLS
- `JWT_ACCESS_SECRET`: long random secret, at least 32 characters
- `FRONTEND_URL`: exact frontend origin, e.g. `http://localhost:3000`

Do not commit `.env`. It is ignored by Git.

## 3. Install and run

```bash
npm install
npm run dev
```

Production build:

```bash
npm run typecheck
npm run build
npm start
```

The server listens on `http://localhost:4000` by default.

## Project layout

```text
src/
  config/                 Environment and PostgreSQL pool
  middleware/             Authentication, logging, centralized errors
  modules/
    auth/                 Auth routes, controllers, service, repository, schemas
    resources/            Config-driven CRUD routes, service, repository, schemas
  types/                  Express request typing
  app.ts                  Express app composition
  server.ts               Startup and graceful shutdown
database/
  schema-migration.sql    Adds password_hash and refresh_tokens
.env.example
README.md
```

## Authentication

### Register

`POST /api/auth/register`

```json
{
  "firstname": "Ayesha",
  "lastname": "Khan",
  "phone": "+923001234567",
  "email": "ayesha@example.com",
  "password": "Use-a-strong-password"
}
```

New registrations receive the `student` role. The API does not allow clients to choose their own role.

### Login

`POST /api/auth/login`

```json
{ "email": "ayesha@example.com", "password": "Use-a-strong-password" }
```

Both endpoints return `accessToken` and `refreshToken`. Send the access token on protected requests:

```http
Authorization: Bearer <accessToken>
```

Access tokens expire after 15 minutes. Refresh tokens are opaque, stored as SHA-256 hashes, rotated on use, and expire after the configured number of days.

### Refresh

`POST /api/auth/refresh`

```json
{ "refreshToken": "<refresh-token-from-login>" }
```

### Current user

`GET /api/auth/me`

Requires a bearer access token.

> Existing database users have no password hash after migration. They cannot log in until they register a new account or an administrator provisions a password hash securely. To bootstrap the first administrator, register an account through the API, then promote that account once using SQL from a trusted database session:
`UPDATE "CAMPUS_SHUTTLE_MANAGEMENT".users SET role = 'admin' WHERE email = 'your-admin-email@example.com';`
Do not expose this operation through a public endpoint and do not add a plaintext password column.

## Resource endpoints

All resource endpoints require authentication. The resource name is one of the following:

| API resource | PostgreSQL table |
|---|---|
| `routes` | `routes` |
| `stops` | `stops` |
| `vehicles` | `vehicles` |
| `drivers` | `driver` |
| `trips` | `trips` |
| `schedules` | `schedules` |
| `students` | `students` |
| `passengers` | `passengers` |
| `bookings` | `bookings` |
| `trip-passengers` | `trip_passenger` |
| `payments` | `payments` |
| `complaints` | `complaints` |
| `feedback` | `feedback` |
| `driver-assignments` | `driver_assignments` |
| `vehicle-maintenance` | `vehicle_maintainance` |
| `transport-reports` | `transport_report` |

For each resource:

```text
GET    /api/resources/{resource}
GET    /api/resources/{resource}/:id
POST   /api/resources/{resource}
PATCH  /api/resources/{resource}/:id
DELETE /api/resources/{resource}/:id
```

List endpoints support `page`, `limit` (maximum 100), `search`, `sort`, `order`, and applicable `status`, `routeid`, `tripsid`, and `vehicleid` filters. Sorting is restricted to columns defined for that resource.

Examples:

```bash
curl "http://localhost:4000/api/routes?page=1&limit=10&search=campus"
curl "http://localhost:4000/api/trips?routeid=2"
curl "http://localhost:4000/api/vehicles/1"
```

Create a route:

```bash
curl -X POST http://localhost:4000/api/routes \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"routename":"North Campus","startloc":"Main Gate","endloc":"North Block","distance":4.5}'
```

Create a booking (the API assigns `userid` from the authenticated user):

```json
{
  "seatsbooked": 1,
  "tripsid": 1,
  "passengerid": 1,
  "status": "Confirmed"
}
```

## Roles and record access

- `student`: may create and manage only their own `bookings`, `complaints`, `feedback`, and `transport-reports`.
- `admin` and `dispatcher`: may manage all resources.
- Other authenticated roles can read resources; writes to operational resources are restricted to `admin` and `dispatcher`.
- The API always derives the owner `userid` from the access token for user-owned records. A client cannot assign a record to another user. The configured `DB_SCHEMA` environment variable selects the PostgreSQL schema and defaults to `CAMPUS_SHUTTLE_MANAGEMENT`.

The supplied schema has no ownership column on most operational tables, so those are manager-managed rather than falsely treating them as individually owned. `students` and `passengers` are related through IDs, but the dump does not define a link from a student row to a login user; the API therefore does not infer that relationship.

## Health check

`GET /api/health` runs a database query and returns HTTP 200 only when PostgreSQL is reachable.

## Response and error format

Success:

```json
{ "success": true, "data": {} }
```

Validation error (400):

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [{ "field": "email", "message": "Invalid email" }]
  }
}
```

Other errors use the same `success:false` / `error` shape. Production responses do not include stack traces. Common status codes: 200, 201, 400, 401, 403, 404 and 500.

## Security and operational notes

- Passwords use Argon2id.
- Access JWTs are short-lived (15 minutes by default).
- Refresh tokens are random opaque values; only SHA-256 hashes are stored and each refresh token is single-use.
- Auth endpoints have rate limiting.
- Helmet, exact-origin CORS, JSON body size limit and request logging are enabled.
- SQL identifiers come only from the fixed resource configuration; query values are parameterized.
- Keep secrets out of Git and rotate exposed credentials.
- In production, use HTTPS, a managed secret store, database backups, and a restricted database role.

## Important schema note

The supplied dump contains a circular, non-null relationship: `bookings.trip_passid` referenced `trip_passenger`, while `trip_passenger.bookingid` referenced `bookings`. That prevents inserting the first booking or passenger row. The included migration removes the redundant reverse foreign key and makes `bookings.trip_passid` nullable; `trip_passenger.bookingid` remains the authoritative link. Create the booking first, then its passenger rows.
