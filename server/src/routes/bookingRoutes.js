import express from 'express';
import {
  bookEvent,
  cancelBooking,
  getMyBookings,
  getEventAttendees,
} from '../controllers/bookingController.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = express.Router();

// User Protected Routes
router.post('/events/:id/book', protect, bookEvent);
router.delete('/bookings/:id', protect, cancelBooking);
router.get('/me/bookings', protect, getMyBookings);

// Organizer Protected Routes
router.get('/organizer/events/:id/attendees', protect, requireRole('ORGANIZER'), getEventAttendees);

export default router;
