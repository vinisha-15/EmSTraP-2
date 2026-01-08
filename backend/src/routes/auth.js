import express from 'express';
const router = express.Router();
import * as authController from '../controllers/authController.js';
import { registerValidation, loginValidation, validate, protect } from '../middleware/validators.js';

// Public routes
router.post('/register', registerValidation, validate, authController.register);
router.post('/login', loginValidation, validate, authController.login);

// Protected routes
router.use(protect);
router.get('/me', authController.getMe);
router.put('/switch-role', authController.switchRole);

export default router;
