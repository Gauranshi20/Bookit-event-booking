import prisma from '../utils/prisma.js';
import { AppError } from '../middlewares/errorHandler.js';

// @desc    Retrieve views, bookings started, bookings confirmed, and conversion rates for a specific event
// @route   GET /api/organizer/events/:id/analytics
export const getEventAnalytics = async (req, res, next) => {
  const { id: eventId } = req.params;

  try {
    // 1. Verify the event exists and is owned by the organizer
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return next(new AppError('No event found with that ID.', 404));
    }

    if (event.organizerId !== req.user.id) {
      return next(new AppError('You do not own this event.', 403));
    }

    // 2. Fetch log aggregations in parallel to improve performance
    const [viewsCount, startedCount, confirmedCount] = await Promise.all([
      prisma.activityLog.count({
        where: {
          eventId,
          action: 'event_viewed',
        },
      }),
      prisma.activityLog.count({
        where: {
          eventId,
          action: 'booking_started',
        },
      }),
      prisma.activityLog.count({
        where: {
          eventId,
          action: 'booking_confirmed',
        },
      }),
    ]);

    // 3. Compute conversion metrics
    // View -> Booking Conversion Rate (Confirmed Bookings / Total Views)
    const viewToBookingRate = viewsCount > 0 
      ? Math.round((confirmedCount / viewsCount) * 100 * 100) / 100 
      : 0;

    // Booking Start -> Booking Confirm Conversion Rate (how many checkout processes completed successfully)
    const checkoutSuccessRate = startedCount > 0 
      ? Math.round((confirmedCount / startedCount) * 100 * 100) / 100 
      : 0;

    res.status(200).json({
      status: 'success',
      data: {
        eventId,
        eventTitle: event.title,
        metrics: {
          totalViews: viewsCount,
          bookingsStarted: startedCount,
          bookingsConfirmed: confirmedCount,
          viewToBookingConversionRate: `${viewToBookingRate}%`,
          checkoutSuccessRate: `${checkoutSuccessRate}%`
        }
      }
    });
  } catch (error) {
    next(error);
  }
};
