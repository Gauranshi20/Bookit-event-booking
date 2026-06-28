import prisma from '../utils/prisma.js';
import { AppError } from '../middlewares/errorHandler.js';

// @desc    Concurrently-safe booking of a seat
// @route   POST /api/events/:id/book
export const bookEvent = async (req, res, next) => {
  const { id: eventId } = req.params;
  const userId = req.user.id;

  try {
    // 1. Log "booking_started" in the activity log (outside transaction, non-blocking)
    // We log this immediately so we track that a user attempted to book, which is vital for analytics.
    prisma.activityLog.create({
      data: {
        eventId,
        userId,
        action: 'booking_started',
      },
    }).catch(err => console.error('Failed to log booking start:', err));

    // 2. Execute transactional reservation with exclusive row locking
    const booking = await prisma.$transaction(async (tx) => {
      // Get exclusive write lock on the event row using SELECT ... FOR UPDATE
      const events = await tx.$queryRaw`
        SELECT id, capacity FROM events WHERE id = ${eventId}::uuid FOR UPDATE
      `;
      
      const event = events[0];
      if (!event) {
        throw new AppError('No event found with that ID.', 404);
      }

      // Check current confirmed bookings count
      const activeBookingsCount = await tx.booking.count({
        where: { eventId },
      });

      // Assert capacity
      if (activeBookingsCount >= event.capacity) {
        throw new AppError('Sold Out', 409); // Required status/message
      }

      // Verify no double booking exists
      const existingBooking = await tx.booking.findUnique({
        where: {
          userId_eventId: {
            
            userId,
            eventId,
          },
        },
      });

      if (existingBooking) {
        throw new AppError('You have already booked a seat for this event.', 400);
      }

      // Create Booking record
      const newBooking = await tx.booking.create({
        data: {
          userId,
          eventId,
        },
      });

      // Log "booking_confirmed" inside the transaction
      await tx.activityLog.create({
        data: {
          eventId,
          userId,
          action: 'booking_confirmed',
        },
      });

      return newBooking;
    });

    res.status(201).json({
      status: 'success',
      data: {
        booking,
      },
    });
  } catch (error) {
    // Handle the custom errors thrown inside the transaction
    next(error);
  }
};

// @desc    Cancel a booking and free up the seat
// @route   DELETE /api/bookings/:id
export const cancelBooking = async (req, res, next) => {
  const { id: bookingId } = req.params;
  const userId = req.user.id;

  try {
    // Find the booking
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      return next(new AppError('No booking found with that ID.', 404));
    }

    // Ensure user owns this booking (or is the organizer of the event)
    const event = await prisma.event.findUnique({
      where: { id: booking.eventId },
    });

    if (booking.userId !== userId && event?.organizerId !== userId) {
      return next(new AppError('You are not authorized to cancel this booking.', 403));
    }

    // Delete booking
    await prisma.booking.delete({
      where: { id: bookingId },
    });

    // Log the cancellation in the activity log
    prisma.activityLog.create({
      data: {
        eventId: booking.eventId,
        userId: booking.userId,
        action: 'booking_cancelled',
      },
    }).catch(err => console.error('Failed to log booking cancellation:', err));

    res.status(200).json({
      status: 'success',
      message: 'Booking cancelled successfully. Seat is now available.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get bookings of the currently logged-in user
// @route   GET /api/me/bookings
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            description: true,
            venue: true,
            dateTime: true,
            price: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formattedBookings = bookings.map((b) => ({
      id: b.id,
      createdAt: b.createdAt,
      event: {
        ...b.event,
        price: parseFloat(b.event.price),
      },
    }));

    res.status(200).json({
      status: 'success',
      data: {
        bookings: formattedBookings,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get lists of attendees for a specific event (Organizer only)
// @route   GET /api/organizer/events/:id/attendees
export const getEventAttendees = async (req, res, next) => {
  const { id: eventId } = req.params;

  try {
    // Verify the event exists and is owned by the requester
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return next(new AppError('No event found with that ID.', 404));
    }

    if (event.organizerId !== req.user.id) {
      return next(new AppError('You do not own this event.', 403));
    }

    // Fetch attendees (users associated with bookings)
    const bookings = await prisma.booking.findMany({
      where: { eventId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    const attendees = bookings.map((b) => ({
      bookingId: b.id,
      bookedAt: b.createdAt,
      user: b.user,
    }));

    res.status(200).json({
      status: 'success',
      data: {
        attendees,
      },
    });
  } catch (error) {
    next(error);
  }
};
