import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing database...');
  await prisma.activityLog.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.event.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Seeding roles and users...');
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create Organizer
  const organizer = await prisma.user.create({
    data: {
      email: 'organizer@bookit.com',
      password: hashedPassword,
      role: 'ORGANIZER',
    },
  });

  // Create Users
  const user1 = await prisma.user.create({
    data: {
      email: 'user1@bookit.com',
      password: hashedPassword,
      role: 'USER',
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: 'user2@bookit.com',
      password: hashedPassword,
      role: 'USER',
    },
  });

  console.log('Seeding events...');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);

  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 5);

  // 1. Upcoming Event with plenty of space
  const techConf = await prisma.event.create({
    data: {
      title: 'Tech Conference 2026',
      description: 'The premier event for full-stack developers and PostgreSQL architects.',
      venue: 'Silicon Valley Hall',
      dateTime: tomorrow,
      capacity: 100,
      price: 99.99,
      organizerId: organizer.id,
    },
  });

  // 2. Upcoming Event with very limited capacity (to test sold-out and concurrency easily)
  const soldOutWorkshop = await prisma.event.create({
    data: {
      title: 'Deep Dive: Postgres Concurrency & Locking',
      description: 'Learn raw PostgreSQL transaction models and ROW locks under load.',
      venue: 'Lab Room B',
      dateTime: nextWeek,
      capacity: 2, // Only 2 seats!
      price: 15.00,
      organizerId: organizer.id,
    },
  });

  // 3. Past Event (to test date filters)
  const pastCooking = await prisma.event.create({
    data: {
      title: 'Gourmet Cooking Workshop',
      description: 'Culinary secrets shared by Michelin star chefs.',
      venue: 'Downtown Kitchen',
      dateTime: pastDate,
      capacity: 15,
      price: 45.00,
      organizerId: organizer.id,
    },
  });

  // 4. Free Event
  const artExhibition = await prisma.event.create({
    data: {
      title: 'Modern Art Expo',
      description: 'An exhibition showcasing contemporary abstract art.',
      venue: 'City Gallery',
      dateTime: nextWeek,
      capacity: 50,
      price: 0.00,
      organizerId: organizer.id,
    },
  });

  console.log('Seeding bookings...');
  // User 1 books the Tech Conference
  await prisma.booking.create({
    data: {
      userId: user1.id,
      eventId: techConf.id,
    },
  });

  // User 1 and User 2 both book the Sold Out Workshop to fill it up completely
  await prisma.booking.create({
    data: {
      userId: user1.id,
      eventId: soldOutWorkshop.id,
    },
  });

  await prisma.booking.create({
    data: {
      userId: user2.id,
      eventId: soldOutWorkshop.id,
    },
  });

  console.log('Seeding activity logs...');
  // Logs for Tech Conference: 10 views, 3 started, 1 confirmed (conversion = 33.3% from started)
  for (let i = 0; i < 10; i++) {
    await prisma.activityLog.create({
      data: {
        eventId: techConf.id,
        action: 'event_viewed',
      },
    });
  }
  for (let i = 0; i < 3; i++) {
    await prisma.activityLog.create({
      data: {
        eventId: techConf.id,
        userId: user1.id,
        action: 'booking_started',
      },
    });
  }
  await prisma.activityLog.create({
    data: {
      eventId: techConf.id,
      userId: user1.id,
      action: 'booking_confirmed',
    },
  });

  // Logs for Sold Out Workshop: 4 views, 2 started, 2 confirmed (conversion = 100%)
  for (let i = 0; i < 4; i++) {
    await prisma.activityLog.create({
      data: {
        eventId: soldOutWorkshop.id,
        action: 'event_viewed',
      },
    });
  }
  await prisma.activityLog.create({
    data: {
      eventId: soldOutWorkshop.id,
      userId: user1.id,
      action: 'booking_started',
    },
  });
  await prisma.activityLog.create({
    data: {
      eventId: soldOutWorkshop.id,
      userId: user1.id,
      action: 'booking_confirmed',
    },
  });
  await prisma.activityLog.create({
    data: {
      eventId: soldOutWorkshop.id,
      userId: user2.id,
      action: 'booking_started',
    },
  });
  await prisma.activityLog.create({
    data: {
      eventId: soldOutWorkshop.id,
      userId: user2.id,
      action: 'booking_confirmed',
    },
  });

  console.log('Seeding complete! Database is ready.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
