import express from 'express';
import {
  getEvents,
  getEventById,
  createEvent,
  editEvent,
  getOrganizerEvents,
} from '../controllers/eventController.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = express.Router();

// Public Routes (Browsing & Detail)
router.get('/events', getEvents);
router.get('/events/:id', getEventById);

// Organizer Protected Routes
router.post('/organizer/events', protect, requireRole('ORGANIZER'), createEvent);
router.patch('/organizer/events/:id', protect, requireRole('ORGANIZER'), editEvent);
router.get('/organizer/events', protect, requireRole('ORGANIZER'), getOrganizerEvents);

export default router;
