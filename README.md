# BookIt — Live Event Booking Platform

A full-stack event booking platform built for a take-home assignment, demonstrating production-quality architecture including **concurrency-safe ticket reservations**, role-based access control, and real-time analytics.

---

## Tech Stack

| Layer        | Technology                         |
|--------------|------------------------------------|
| Frontend     | React 18, Vite, Tailwind CSS       |
| Backend      | Node.js, Express.js (ESM)          |
| Database     | PostgreSQL 15                      |
| ORM          | Prisma 5                           |
| Auth         | JWT (jsonwebtoken) + bcryptjs      |
| Container    | Docker & Docker Compose            |

---

## Project Structure

```
BOOK_IT/
├── client/                  # React Vite Frontend
│   ├── src/
│   │   ├── components/      # Reusable UI: Navbar, ProtectedRoute
│   │   ├── context/         # AuthContext (global session state)
│   │   ├── pages/           # All application pages
│   │   └── services/        # Axios API client (api.js)
│   ├── tailwind.config.js   # Design system colors & fonts
│   └── Dockerfile
│
├── server/                  # Express API Backend
│   ├── src/
│   │   ├── controllers/     # Business logic per domain
│   │   ├── middlewares/     # JWT auth, role checks, error handler
│   │   ├── routes/          # Express router definitions
│   │   └── utils/           # Prisma singleton
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   ├── migrations/      # Version-controlled SQL migrations
│   │   └── seed.js          # Database seeding script
│   ├── scripts/
│   │   └── test-concurrency.js  # Concurrency race condition test
│   └── Dockerfile
│
├── docker-compose.yml       # Full-stack orchestration
├── README.md
└── NOTES.md                 # Interview prep notes
```

---

## Quick Start (Docker — Recommended)

> **Prerequisites**: Docker Desktop must be installed and running.

```bash
# 1. Clone the repository
git clone <repository-url>
cd BOOK_IT

# 2. Start all services (db + server + client)
docker compose up --build

# Services will be available at:
# - Frontend:  http://localhost:5173
# - API:       http://localhost:5000
# - Database:  localhost:5432
```

> The `server` container automatically runs `prisma migrate deploy` and `prisma seed` on startup.

---

## Quick Start (Local — No Docker)

### Prerequisites
- Node.js 18+
- PostgreSQL 15 running locally on port `5432`

### 1. Database Setup

Create the database in PostgreSQL:
```sql
CREATE DATABASE bookit;
```

### 2. Backend Setup

```bash
cd server
npm install

# Configure environment variables
cp .env.example .env
# Edit .env and set DATABASE_URL, JWT_SECRET, PORT

# Run migrations
npx prisma migrate deploy

# Seed the database with sample data
node prisma/seed.js

# Start the development server
npm run dev
```

### 3. Frontend Setup

```bash
cd client
npm install
npm run dev
```

---

## Environment Variables

### Server (`server/.env`)

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/bookit?schema=public"
PORT=5000
JWT_SECRET="your-super-secret-jwt-key"
NODE_ENV="development"
CLIENT_URL="http://localhost:5173"
```

### Client (`client/.env`)

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Seed Accounts

After running `prisma seed`, the following accounts are available:

| Email                    | Password      | Role        |
|--------------------------|---------------|-------------|
| `organizer@bookit.com`   | `password123` | `ORGANIZER` |
| `user1@bookit.com`       | `password123` | `USER`      |
| `user2@bookit.com`       | `password123` | `USER`      |

> The seed also creates a **"Sold Out"** event with capacity=2, both seats already booked, so you can immediately test the `409 Conflict` response.

---

## API Endpoints

### Authentication
| Method | Endpoint             | Access  | Description          |
|--------|----------------------|---------|----------------------|
| POST   | `/api/auth/signup`   | Public  | Register new user    |
| POST   | `/api/auth/login`    | Public  | Login, receive JWT   |
| POST   | `/api/auth/logout`   | Public  | Logout instruction   |

### Events
| Method | Endpoint                    | Access        | Description                    |
|--------|-----------------------------|---------------|--------------------------------|
| GET    | `/api/events`               | Public        | Browse + search + paginate     |
| GET    | `/api/events/:id`           | Public        | Event detail (logs view)       |
| POST   | `/api/organizer/events`     | Organizer     | Create event                   |
| PATCH  | `/api/organizer/events/:id` | Organizer     | Edit event                     |
| GET    | `/api/organizer/events`     | Organizer     | List own events                |

### Bookings
| Method | Endpoint                                  | Access    | Description                      |
|--------|-------------------------------------------|-----------|----------------------------------|
| POST   | `/api/events/:id/book`                    | User      | Book ticket (concurrency-safe)   |
| DELETE | `/api/bookings/:id`                       | User      | Cancel booking                   |
| GET    | `/api/me/bookings`                        | User      | View own bookings                |
| GET    | `/api/organizer/events/:id/attendees`     | Organizer | View attendee roster             |
| GET    | `/api/organizer/events/:id/analytics`     | Organizer | View conversion analytics        |

---

## Concurrency Safety

The most critical feature. When two users simultaneously attempt to book the **last available seat**:

```
┌─────────────────────────────────────────────────────────────────┐
│  Transaction A                    Transaction B                  │
│  ─────────────                    ─────────────                  │
│  BEGIN TRANSACTION                BEGIN TRANSACTION              │
│  SELECT ... FOR UPDATE ←──────── (BLOCKED by A's lock)          │
│  COUNT bookings = 0               ...waiting...                  │
│  0 < 1 capacity → INSERT ✓        ...waiting...                  │
│  COMMIT → Lock released           Unblocked                      │
│                                   COUNT bookings = 1             │
│                                   1 ≥ 1 capacity → THROW 409    │
│                                   ROLLBACK                       │
└─────────────────────────────────────────────────────────────────┘
```

**Implementation**: `SELECT id, capacity FROM events WHERE id = $1 FOR UPDATE` inside `prisma.$transaction()`.

**Test the concurrency guard:**
```bash
cd server
node scripts/test-concurrency.js
```

Expected output:
```
[SUCCESS] Concurrency test passed!
- Exactly one request succeeded (201 Created).
- The other request was rejected with 409 Conflict ("Sold Out").
```

---

## Database Schema

```
users
  id (UUID PK), email (UNIQUE), password, role (USER|ORGANIZER)

events
  id (UUID PK), title, description, venue, dateTime, capacity, price, organizerId (FK → users)

bookings
  id (UUID PK), userId (FK → users), eventId (FK → events)
  UNIQUE(userId, eventId)   ← prevents double-booking

activity_logs
  id (UUID PK), userId? (FK → users), eventId? (FK → events), action, createdAt
  INDEX(eventId, action)    ← fast analytics aggregation
```

---

## Running Tests

```bash
# Integration: Concurrency race condition test (requires server running)
cd server
node scripts/test-concurrency.js
```
