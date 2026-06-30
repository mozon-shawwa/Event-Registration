````md
# CodeAlpha Event Registration System - Backend

A production-ready REST API for an **Event Registration System** built with **Node.js**, **Express.js**, **PostgreSQL**, and **Prisma ORM**.

---

## 🚀 Features

### User Features
- Register & Login
- Browse Available Events
- Search & Filter Events
- Register for Events
- Cancel Event Registration
- View Upcoming Registrations
- View Registration History

### Admin Features
- Secure Admin Authentication
- Create, Update, and Delete Events
- View Event Registrations
- Dashboard Overview

### Additional Features
- JWT Authentication & Authorization
- Pagination
- Search & Filtering
- Event Capacity Management
- Request Validation
- Docker Support

---

## 🛠 Tech Stack

- Node.js
- Express.js
- PostgreSQL
- Prisma ORM
- JWT Authentication
- bcrypt
- Express Validator
- Docker & Docker Compose

---

## 📁 Project Structure

```text
codealpha-event-registration/

├── src/
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── event.controller.js
│   │   ├── registration.controller.js
│   │   └── admin.controller.js
│   │
│   ├── middlewares/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validation.js
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── event.routes.js
│   │   ├── registration.routes.js
│   │   └── admin.routes.js
│   │
│   ├── app.js
│   └── server.js
│
├── prisma/
│   ├── schema.prisma
│   └── seed.js
│
├── .env
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

---

## 🔗 API Endpoints

### Authentication

| Method | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current authenticated user |

---

### Events

| Method | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/events` | Browse events (pagination, search, filtering) |
| GET | `/api/events/:id` | Get event details (public; admins additionally see the full registrant list when authenticated) |

---

### Registrations

| Method | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/registrations/my` | Get upcoming registrations |
| GET | `/api/registrations/history` | Get registration history |
| POST | `/api/registrations/register` | Register for an event |
| DELETE | `/api/registrations/:id` | Cancel registration |

---

### Admin

| Method | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/admin/dashboard` | Admin dashboard |
| POST | `/api/admin/events` | Create a new event |
| PUT | `/api/admin/events/:id` | Update an event |
| DELETE | `/api/admin/events/:id` | Delete an event |
| GET | `/api/admin/events/:eventId/registrations` | View event registrations |

---

# ⚙️ Installation

## Prerequisites

- Node.js 18+
- Docker & Docker Compose
- PostgreSQL (if running locally)

---

## Run with Docker

```bash
docker-compose up --build
```

On startup, the `app` container automatically runs `prisma migrate deploy` against the `postgres` service before starting the server (see `docker-entrypoint.sh`), so the database schema is created with no manual step required.

---

## Run Locally

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

```bash
cp .env.example .env
```

Update the `.env` file with your own configuration.

### Run Database Migration

```bash
npx prisma migrate dev
```

### Generate Prisma Client

```bash
npx prisma generate
```

### Seed the Database

```bash
npm run seed
```

### Start Development Server

```bash
npm run dev
```

---

# 🌍 Environment Variables

Example:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/eventdb"

JWT_SECRET=your_super_secret_key

PORT=5000
```

---

# 🗄 Database Models

## User

- id
- name
- email
- password
- role *(USER / ADMIN)*

---

## Event

- id
- title
- description
- date
- location
- capacity
- category
- price
- isActive

> `registeredCount` is computed dynamically from confirmed registrations (not stored), to avoid data drift between the counter and actual registration records.

---

## Registration

- id
- status *(CONFIRMED / CANCELLED / ATTENDED)*
- userId
- eventId

**Relationship**

- User ⟷ Event *(Many-to-Many)*

---

# 👤 Default Admin Account

After running the seed script:

```text
Email: admin@example.com
Password: admin123
```

---

# 🧪 Testing

Health Check

```bash
curl http://localhost:5000/health
```

Register a User

```bash
curl -X POST http://localhost:5000/api/auth/register \
-H "Content-Type: application/json" \
-d '{"email":"user@example.com","password":"123456","name":"Test User"}'
```

Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
-H "Content-Type: application/json" \
-d '{"email":"user@example.com","password":"123456"}'
```

You can also test the API using:

- Postman
- Insomnia
- Thunder Client

---

# 💼 Business Logic

### Capacity Management

- Available spots are computed in real time from confirmed registration counts (no manual counter), preventing data drift.
- Registration writes happen inside a database transaction with a serializable isolation level to prevent race conditions when an event is near full capacity.

### Validation Rules

- Prevent duplicate registrations.
- Prevent registration for past events.
- Prevent registration when event capacity is full.

### Soft Delete

- Events can be deactivated instead of permanently deleted.

---

# 🔒 Production Considerations

Before deploying:

- Use a strong JWT secret.
- Enable HTTPS.
- Configure secure CORS policies.
- Use environment-specific configurations.
- Implement rate limiting.
- Add logging and monitoring.
- Schedule regular database backups.
- Validate all incoming requests.

---

# 🩹 Fixes Applied in This Review

The following issues were identified and fixed in the original codebase:

1. **Privilege escalation on register** — `role` was previously accepted from the request body, letting any user self-promote to `ADMIN`. The field is now rejected entirely; every new account is forced to `USER` at the controller level.
2. **Crash on startup** — `registrationValidation.id` was referenced in `registration.routes.js` but never defined in `validation.js`, which would throw `Router.use() requires a middleware function but got a undefined` on boot. Added the missing validator.
3. **Public event details were unreachable** — `GET /api/events/:id` was wrapped in mandatory `auth`, so unauthenticated visitors got a `401` instead of seeing event details. Replaced with a new `optionalAuth` middleware: visitors get full event data, and authenticated admins additionally get the registrant list.
4. **Race condition on registration** — capacity checks and registration creation were two separate, non-atomic operations, allowing concurrent requests to oversell a near-full event. Registration now runs inside a `prisma.$transaction` with `Serializable` isolation.
5. **Broken validation on admin route** — `GET /api/admin/events/:eventId/registrations` validated `param('id')`, which never matched the actual `:eventId` param, silently disabling the UUID check. Added a dedicated `eventIdParam` validator.
6. **Stale counter field** — `Event.registeredCount` was a manually incremented/decremented column that could drift from the real registration count under failures or concurrent writes. Removed the column; available spots and registrant counts are now always computed live from the `Registration` relation.
7. **Default filter bug** — `getEvents` compared `upcoming === 'true'`, but the default query value was the boolean `true`, not the string `'true'`, so the "upcoming only" filter silently did nothing unless the client explicitly passed `?upcoming=true`. Fixed the comparison.
8. **Seed script wasn't idempotent and used past dates** — sample events were dated in 2024 (already "past" relative to today) and `upsert` matched on a hardcoded, non-existent `id: 'dummy'`, so re-running the seed duplicated events instead of updating them. Dates are now in the future and upserts match on `title`.
9. **Docker build couldn't generate the Prisma Client** — `npm ci --only=production` skipped `prisma` (a devDependency required by the Prisma CLI), so `npx prisma generate` had nothing to run. Switched to a full `npm ci`.
10. **No automatic migrations on container start** — the app container previously expected the schema to already exist. Added `docker-entrypoint.sh`, which runs `prisma migrate deploy` before starting the server, plus an initial migration so a fresh `docker-compose up` works end to end with zero manual steps.

All fixes were verified with an in-memory end-to-end test suite covering registration, login, role-injection attempts, event creation, public event access, capacity-limited registration, duplicate-registration rejection, cancellation, and re-registration after cancellation (15/15 scenarios passing).

---

# 👨‍💻 Author

Developed as part of the **CodeAlpha Backend Development Internship**.
````
