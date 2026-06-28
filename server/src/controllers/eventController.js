import prisma from '../utils/prisma.js';
import { AppError } from '../middlewares/errorHandler.js';

// @desc    Browse, search, and paginate upcoming events
// @route   GET /api/events
export const getEvents = async (req, res, next) => {
  try {
    const { search, date, page = 1 } = req.query;
    const limit = 20;
    const skip = (parseInt(page, 10) - 1) * limit;

    const whereClause = {};

    // 1. Title Search (Case-Insensitive)
    if (search) {
      whereClause.title = {
        contains: search,
        mode: 'insensitive',
      };
    }

    // 2. Date Filtering (Matches the specific calendar date)
    if (date) {
      const startDate = new Date(date);
      startDate.setUTCHours(0, 0, 0, 0);

      const endDate = new Date(date);
      endDate.setUTCHours(23, 59, 59, 999);

      whereClause.dateTime = {
        gte: startDate,
        lte: endDate,
      };
    }

    // 3. Count total matching events
    const totalEvents = await prisma.event.count({ where: whereClause });

    // 4. Fetch page of events with booking counts
    const events = await prisma.event.findMany({
      where: whereClause,
      include: {
        _count: {
          select: { bookings: true }, // Count confirmed bookings
        },
      },
      orderBy: {
        dateTime: 'asc',
      },
      skip: isNaN(skip) || skip < 0 ? 0 : skip,
      take: limit,
    });

    // 5. Map attributes for clean client utilization
    const formattedEvents = events.map((event) => {
      const bookingsSold = event._count.bookings;
      const seatsRemaining = Math.max(0, event.capacity - bookingsSold);
      const isSoldOut = seatsRemaining <= 0;

      return {
        id: event.id,
        title: event.title,
        description: event.description,
        venue: event.venue,
        dateTime: event.dateTime,
        capacity: event.capacity,
        price: parseFloat(event.price),
        bookingsSold,
        seatsRemaining,
        isSoldOut,
      };
    });

    res.status(200).json({
      status: 'success',
      pagination: {
        totalItems: totalEvents,
        totalPages: Math.ceil(totalEvents / limit),
        currentPage: parseInt(page, 10),
        limit,
      },
      data: {
        events: formattedEvents,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get event detail & log an 'event_viewed' activity
// @route   GET /api/events/:id
export const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id; // Optional: if logged in, attach to log

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!event) {
      return next(new AppError('No event found with that ID.', 404));
    }

    const bookingsSold = event._count.bookings;
    const seatsRemaining = Math.max(0, event.capacity - bookingsSold);
    const isSoldOut = seatsRemaining <= 0;

    // Log the event view asynchronously (non-blocking for quick page render)
    prisma.activityLog.create({
      data: {
        eventId: event.id,
        userId: userId || null,
        action: 'event_viewed',
      },
    }).catch(err => console.error('Failed to log event view:', err));

    res.status(200).json({
      status: 'success',
      data: {
        event: {
          id: event.id,
          title: event.title,
          description: event.description,
          venue: event.venue,
          dateTime: event.dateTime,
          capacity: event.capacity,
          price: parseFloat(event.price),
          bookingsSold,
          seatsRemaining,
          isSoldOut,
          organizerId: event.organizerId,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new event (Organizer only)
// @route   POST /api/organizer/events
export const createEvent = async (req, res, next) => {
  try {
    const { title, description, venue, dateTime, capacity, price } = req.body;

    if (!title || !venue || !dateTime || capacity === undefined || price === undefined) {
      return next(new AppError('Please provide title, venue, dateTime, capacity, and price.', 400));
    }

    if (parseInt(capacity, 10) <= 0) {
      return next(new AppError('Capacity must be a positive integer.', 400));
    }

    if (parseFloat(price) < 0) {
      return next(new AppError('Price cannot be negative.', 400));
    }

    const event = await prisma.event.create({
      data: {
        title,
        description: description || '',
        venue,
        dateTime: new Date(dateTime),
        capacity: parseInt(capacity, 10),
        price: parseFloat(price),
        organizerId: req.user.id,
      },
    });

    res.status(201).json({
      status: 'success',
      data: {
        event,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Edit event metadata and check capacity bounds (Organizer only)
// @route   PATCH /api/organizer/events/:id
export const editEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, venue, dateTime, capacity, price } = req.body;

    // Find the event and ensure organizer owns it
    const event = await prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      return next(new AppError('No event found with that ID.', 404));
    }

    if (event.organizerId !== req.user.id) {
      return next(new AppError('You do not own this event.', 403));
    }

    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (venue) updateData.venue = venue;
    if (dateTime) updateData.dateTime = new Date(dateTime);
    if (price !== undefined) {
      if (parseFloat(price) < 0) return next(new AppError('Price cannot be negative.', 400));
      updateData.price = parseFloat(price);
    }

    // Capacity checks
    if (capacity !== undefined) {
      const newCapacity = parseInt(capacity, 10);
      if (newCapacity <= 0) {
        return next(new AppError('Capacity must be a positive integer.', 400));
      }

      // Query current sales count
      const activeBookingsCount = await prisma.booking.count({
        where: { eventId: id },
      });

      if (newCapacity < activeBookingsCount) {
        return next(
          new AppError(
            `Capacity cannot be reduced below the number of confirmed bookings (${activeBookingsCount}).`,
            400
          )
        );
      }

      updateData.capacity = newCapacity;
    }

    const updatedEvent = await prisma.event.update({
      where: { id },
      data: updateData,
    });

    res.status(200).json({
      status: 'success',
      data: {
        event: updatedEvent,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Fetch organizer's events and sales numbers (Organizer only)
// @route   GET /api/organizer/events
export const getOrganizerEvents = async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      where: { organizerId: req.user.id },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
      orderBy: {
        dateTime: 'asc',
      },
    });

    const formattedEvents = events.map((event) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      venue: event.venue,
      dateTime: event.dateTime,
      capacity: event.capacity,
      price: parseFloat(event.price),
      bookingsSold: event._count.bookings,
      seatsRemaining: Math.max(0, event.capacity - event._count.bookings),
    }));

    res.status(200).json({
      status: 'success',
      data: {
        events: formattedEvents,
      },
    });
  } catch (error) {
    next(error);
  }
};
