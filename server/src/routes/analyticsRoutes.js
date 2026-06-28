import express from 'express';
import { getEventAnalytics } from '../controllers/analyticsController.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = express.Router();

// Organizer Protected Route
router.get('/organizer/events/:id/analytics', protect, requireRole('ORGANIZER'), getEventAnalytics);

export default router;
