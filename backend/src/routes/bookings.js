import express from 'express';
const router = express.Router();
import * as bookingController from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/validators.js';
import { body } from 'express-validator';

// Protected routes (require authentication)
router.use(protect);

// Booking validation rules
const bookingValidation = [
  body('pickupLocation.lat').isNumeric().withMessage('Valid pickup latitude is required'),
  body('pickupLocation.lng').isNumeric().withMessage('Valid pickup longitude is required'),
  body('pickupLocation.address').notEmpty().withMessage('Pickup address is required'),
  body('destination.lat').isNumeric().withMessage('Valid destination latitude is required'),
  body('destination.lng').isNumeric().withMessage('Valid destination longitude is required'),
  body('destination.name').notEmpty().withMessage('Destination name is required'),
  body('patientDetails.name').notEmpty().withMessage('Patient name is required'),
  body('patientDetails.age').isInt({ min: 0 }).withMessage('Valid patient age is required'),
  body('emergencyContacts').isArray({ min: 1 }).withMessage('At least one emergency contact is required'),
  body('emergencyContacts.*.name').notEmpty().withMessage('Contact name is required'),
  body('emergencyContacts.*.phone').notEmpty().withMessage('Contact phone is required'),
];

// Routes
router
  .route('/')
  .get(bookingController.getUserBookings)
  .post(bookingValidation, bookingController.createBooking);

router
  .route('/:id')
  .get(bookingController.getBooking);

router
  .route('/:id/status')
  .put(
    authorize('AMBULANCE_DRIVER', 'ADMIN'),
    [
      body('status').notEmpty().withMessage('Status is required'),
      body('location.lat').optional().isNumeric(),
      body('location.lng').optional().isNumeric()
    ],
    bookingController.updateBookingStatus
  );

router
  .route('/:id/cancel')
  .put(
    [
      body('reason').optional().isString()
    ],
    bookingController.cancelBooking
  );

  export default router;
