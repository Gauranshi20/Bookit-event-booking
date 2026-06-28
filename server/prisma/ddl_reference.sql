-- Reference SQL DDL for PostgreSQL Schema

-- 1. Create Enums
CREATE TYPE "Role" AS ENUM ('USER', 'ORGANIZER');

-- 2. Create Users Table
CREATE TABLE "User" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) UNIQUE NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create Events Table
CREATE TABLE "Event" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL,
    "venue" VARCHAR(255) NOT NULL,
    "dateTime" TIMESTAMP WITH TIME ZONE NOT NULL,
    "capacity" INTEGER NOT NULL,
    "price" DECIMAL(10, 2) NOT NULL,
    "organizerId" UUID NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fk_event_organizer" FOREIGN KEY ("organizerId") REFERENCES "User"("id") ON DELETE CASCADE
);

-- 4. Create Bookings Table
CREATE TABLE "Booking" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fk_booking_user" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE,
    CONSTRAINT "fk_booking_event" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE,
    -- Prevent double booking
    CONSTRAINT "unique_user_event_booking" UNIQUE ("userId", "eventId")
);

-- 5. Create Activity Logs Table
CREATE TABLE "ActivityLog" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID,
    "eventId" UUID,
    "action" VARCHAR(50) NOT NULL, -- 'event_viewed', 'booking_started', 'booking_confirmed', 'booking_cancelled'
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fk_log_user" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL,
    CONSTRAINT "fk_log_event" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE
);

-- 6. Performance & Search Optimization Indexes
CREATE INDEX "idx_event_title" ON "Event"("title");
CREATE INDEX "idx_event_datetime" ON "Event"("dateTime");
CREATE INDEX "idx_booking_event" ON "Booking"("eventId");
CREATE INDEX "idx_activity_log_event_action" ON "ActivityLog"("eventId", "action");
