import express from 'express';
const router = express.Router();
import * as userController from '../controllers/userController.js';
import { protect, authorize } from '../middleware/validators.js';
import { body } from 'express-validator';

// Protected routes (require authentication)
router.use(protect);

// Profile routes
router.get('/profile', userController.getUserProfile);

router.put(
  '/profile',
  [
    body('name').optional().trim(),
    body('phone').optional().trim().isMobilePhone(),
    body('address').optional().isObject(),
    body('address.street').optional().trim(),
    body('address.city').optional().trim(),
    body('address.state').optional().trim(),
    body('address.pincode').optional().trim(),
    body('address.coordinates').optional().isObject(),
    body('address.coordinates.lat').optional().isNumeric(),
    body('address.coordinates.lng').optional().isNumeric()
  ],
  userController.updateProfile
);

// Driver availability
router.put(
  '/availability',
  authorize('AMBULANCE_DRIVER'),
  [
    body('isAvailable').isBoolean()
  ],
  userController.updateAvailability
);

// Nearby drivers
router.get('/drivers/nearby', userController.getNearbyDrivers);

// User statistics
router.get('/stats', userController.getUserStats);

// Admin routes
router.use(authorize('ADMIN'));

// Get all users (admin only)
router.get('/', userController.getUsers);

export default router;
