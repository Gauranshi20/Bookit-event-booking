# NOTES.md — Interview Preparation for BookIt

This document contains the most likely interview questions about this project and the expected, confident answers.

---

## 1. System Architecture

**Q: Walk me through the system architecture.**

**A:** BookIt is a three-tier web application:
1. **Presentation layer**: React 18 SPA built with Vite. It communicates with the backend exclusively via REST API calls through an Axios client. State is managed with React Context (auth) and local component state.
2. **Application layer**: Node.js + Express.js using ES Modules. It validates JWTs, enforces role-based access, processes business logic in controllers, and delegates all data access to Prisma.
3. **Data layer**: PostgreSQL 15. Prisma ORM generates type-safe query clients from `schema.prisma`, and all schema changes are version-controlled through migration files.

---

## 2. The Most Important Feature: Concurrency-Safe Booking

**Q: How did you prevent two users from booking the last available seat simultaneously?**

**A:** I used **PostgreSQL row-level locking** inside a **database transaction**.

When a user clicks "Book Ticket", the backend:
1. Opens a `prisma.$transaction()` block.
2. Issues `SELECT id, capacity FROM events WHERE id = $1 FOR UPDATE` — this locks the specific event row so no other transaction can read or write to it until this one commits.
3. Counts the current confirmed bookings.
4. If `bookingsCount >= capacity`, throws `AppError('Sold Out', 409)` and the transaction rolls back.
5. Otherwise, inserts the booking and commits — releasing the lock.

The second concurrent transaction is blocked at step 2 while the first holds the lock. Once the first commits, the second unblocks, re-reads the now-updated count, and correctly detects the sold-out state.

**Q: Why not just use `findUnique` to read capacity inside the transaction?**

**A:** Prisma's `findUnique` does a normal shared read. Two transactions could both read "1 seat remaining" simultaneously, both conclude "I can book", and both insert — overBooking the event. `FOR UPDATE` forces an **exclusive write lock** at the read stage, serialising the critical section.

**Q: What HTTP status code does the failed booking return?**

**A:** `409 Conflict` with body `{ "message": "Sold Out" }`, exactly as required by the assignment.

---

## 3. Database Design

**Q: Why UUIDs instead of auto-incrementing integer IDs?**

**A:** Three reasons:
1. **Security**: Sequential IDs let attackers enumerate resources (e.g., `GET /events/1`, `/events/2`...). UUIDs are unguessable.
2. **Distributed safety**: UUIDs can be generated without coordinating with a database sequence — useful if we ever shard the database or generate IDs on the client.
3. **Merge safety**: When combining records from multiple databases (e.g., analytics aggregation), UUID keys never collide.

**Q: Explain your index strategy.**

**A:**
- `idx_event_title` — B-tree index for case-insensitive `ILIKE` search queries.
- `idx_event_datetime` — B-tree index for date range filters and `ORDER BY dateTime` pagination.
- `idx_booking_event` — Allows fast `COUNT(*)` queries to calculate remaining capacity without a full table scan.
- `idx_activity_log_event_action` — Composite index. The analytics endpoint queries `WHERE eventId = X AND action = 'event_viewed'`. This compound index satisfies the query entirely without touching the table heap (index-only scan).

**Q: Why does `activity_logs.userId` use `ON DELETE SET NULL` instead of `ON DELETE CASCADE`?**

**A:** Because analytics data represents historical events. If a user deletes their account, we still want to preserve the log records (views, bookings) for the event's conversion metrics. Setting `userId` to `NULL` retains the log row while cleanly removing the reference to the deleted user.

---

## 4. Authentication & Authorization

**Q: How does JWT authentication work in this project?**

**A:**
1. On login, the server issues a signed JWT containing `{ id: userId }` with a 24-hour expiry.
2. The client stores the token in `localStorage` and attaches it to every API request via an Axios request interceptor: `Authorization: Bearer <token>`.
3. On protected routes, the `protect` middleware extracts the token, verifies it with `jwt.verify()`, fetches the user from the database, and attaches it to `req.user`.
4. Role-specific routes additionally pass through `requireRole('ORGANIZER')` which checks `req.user.role`.

**Q: What's the trade-off of storing JWT in localStorage vs HttpOnly cookies?**

**A:** `localStorage` is vulnerable to XSS attacks — injected JavaScript can steal the token. `HttpOnly` cookies are invisible to JavaScript, preventing XSS token theft, but introduce CSRF risk. For this take-home, `localStorage` was chosen for simplicity, but in production I'd use `HttpOnly`, `SameSite=Strict` cookies with CSRF tokens.

**Q: Why is bcrypt's cost factor set to 10?**

**A:** bcrypt's work factor is intentionally slow to make brute-force attacks expensive. Factor 10 means ~100ms per hash on modern hardware — fast enough for legitimate users but too slow for attackers to brute-force millions of candidates per second.

---

## 5. API Design

**Q: Why use `PATCH` for editing events instead of `PUT`?**

**A:** `PUT` is idempotent and replaces the entire resource — the client must send all fields. `PATCH` applies a partial update — the client only sends what changed. Since the organizer dashboard might only change the price or capacity, `PATCH` is semantically correct and saves bandwidth.

**Q: How does your pagination work?**

**A:** Offset-based pagination using Prisma's `skip` and `take`. `skip = (page - 1) * limit` and `take = limit (20)`. I also run a `prisma.event.count()` in the same request to return `totalPages` to the client so it can render pagination controls. The `dateTime` index keeps the `ORDER BY dateTime ASC` efficient.

**Q: What is the N+1 query problem and how did you avoid it?**

**A:** N+1 occurs when fetching a list of N items and then making 1 additional query per item — e.g. fetching 20 events and then 20 separate queries to count bookings for each. I avoided it using Prisma's `include: { _count: { select: { bookings: true } } }`, which compiles to a single SQL query with a GROUP BY aggregation — always 1 query regardless of how many events exist.

---

## 6. Frontend Architecture

**Q: Why React Context for auth state instead of Redux?**

**A:** Auth state is low-frequency (only changes on login/logout) and globally needed. React Context is purpose-built for this pattern without the boilerplate of Redux reducers, actions, and stores. For complex, high-frequency global state (e.g., a real-time collaborative editor), Redux/Zustand would be more appropriate.

**Q: How do you handle session persistence across page refreshes?**

**A:** On mount, `AuthContext` runs a `useEffect` that checks `localStorage` for a saved token and user object. If found, it restores the session to React state before the route guards execute. The route guards also check `loading: true` during this recovery phase and render a spinner instead of redirecting prematurely.

**Q: Why protect routes on both frontend and backend?**

**A:** They serve different purposes. Frontend guards are for **UX** — prevent rendering a broken organizer dashboard to a regular user, and redirect immediately. Backend guards are for **security** — the real enforcement boundary. Frontend JavaScript can always be manipulated in browser DevTools, so we must never rely on it alone.

---

## 7. Activity Logs & Analytics

**Q: Why log `booking_started` outside the transaction but `booking_confirmed` inside?**

**A:** `booking_started` should record every attempt, including failed ones (sold out, duplicate). If it were inside the transaction, a failed/rolled-back transaction would also delete the log — we'd lose visibility into how many users attempted but failed. `booking_confirmed`, however, must only exist when a booking actually completes. Logging it inside the transaction ensures it rolls back with the booking if something goes wrong.

**Q: How does the analytics conversion rate work?**

**A:**
- **View-to-Booking Rate** = `bookings_confirmed / event_viewed × 100`
- **Checkout Success Rate** = `bookings_confirmed / booking_started × 100`

A low checkout success rate (e.g. 30%) would indicate users are dropping off between clicking "Book" and completing the reservation — likely due to sold-out conflicts or authentication barriers.

---

## 8. Scaling & Production Considerations

**Q: What would you change if this needed to handle 10,000 concurrent booking requests?**

**A:**
1. **Connection pooling**: Add PgBouncer in front of PostgreSQL to manage connection limits.
2. **Queue-based booking**: Instead of direct DB locks, push booking requests into a job queue (Bull/Redis). A single worker processes them sequentially, eliminating lock contention entirely.
3. **Caching**: Cache event lists in Redis with a short TTL (30s). The browse page doesn't need real-time accuracy.
4. **Read replicas**: Route all `GET /events` queries to a PostgreSQL read replica, reserving the primary for writes.
5. **Horizontal scaling**: Run multiple Express instances behind a load balancer. The stateless JWT design means any instance can handle any request.

**Q: How would you implement email notifications after booking?**

**A:** Use an async job queue (e.g. BullMQ + Redis). After the booking transaction commits, push a job `{ type: 'BOOKING_CONFIRMED', userId, eventId }` to the queue. A separate worker process dequeues it and calls an email service (SendGrid, SES). This keeps the booking API response fast and decouples email delivery from the critical booking path.

## AI Assistance
AI tools (Cursor/Antigravity/ChatGPT) were used to accelerate development, generate boilerplate code, explain PostgreSQL concepts, and assist with debugging.
However, all generated code was reviewed, tested, and modified where necessary. During development, I rejected or changed AI suggestions whenever they did not match the assignment requirements or failed during implementation. Examples included fixing Prisma configuration issues, correcting environment variables, validating database migrations, and verifying concurrency behaviour through testing before accepting the implementation.
