import Booking from '../models/Booking.js';
import User from '../models/User.js';
import { validationResult } from 'express-validator';

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private
export const createBooking = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      pickupLocation,
      destination,
      patientDetails,
      emergencyContacts
    } = req.body;

    // Find available ambulance driver (simplified example)
    const driver = await User.findOne({
      role: 'AMBULANCE_DRIVER',
      isAvailable: true
    });

    if (!driver) {
      return res.status(400).json({ message: 'No available ambulance drivers at the moment' });
    }

    // Create booking
    const booking = new Booking({
      user: req.user.id,
      ambulanceDriver: driver._id,
      hospital: req.body.hospitalId, // Assuming hospital ID is provided in the request
      pickupLocation: {
        type: 'Point',
        coordinates: [pickupLocation.lng, pickupLocation.lat],
        address: pickupLocation.address,
        city: pickupLocation.city,
        state: pickupLocation.state,
        pincode: pickupLocation.pincode
      },
      destination: {
        type: 'Point',
        coordinates: [destination.lng, destination.lat],
        name: destination.name,
        address: destination.address,
        city: destination.city,
        state: destination.state,
        pincode: destination.pincode
      },
      patientDetails,
      emergencyContacts,
      status: 'REQUESTED',
      fare: calculateFare(pickupLocation, destination) // Implement this function based on your pricing model
    });

    await booking.save();

    // Notify driver via WebSocket
    const io = req.app.get('io');
    io.to(`driver_${driver._id}`).emit('new_booking', booking);

    res.status(201).json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all bookings for the current user
// @route   GET /api/bookings
// @access  Private
export const getUserBookings = async (req, res, next) => {
  try {
    let query = { user: req.user.id };
    
    // If user is a driver, show their assigned bookings
    if (req.user.role === 'AMBULANCE_DRIVER') {
      query = { ambulanceDriver: req.user.id };
    }
    
    // If user is hospital staff, show bookings for their hospital
    if (req.user.role === 'HOSPITAL_STAFF') {
      query = { hospital: req.user.hospital };
    }

    const bookings = await Booking.find(query)
      .populate('user', 'name email phone')
      .populate('ambulanceDriver', 'name phone')
      .sort('-createdAt');

    res.json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
export const getBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('ambulanceDriver', 'name phone')
      .populate('hospital', 'name address phone');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is authorized to view this booking
    if (
      booking.user._id.toString() !== req.user.id &&
      booking.ambulanceDriver._id.toString() !== req.user.id &&
      req.user.role !== 'ADMIN'
    ) {
      return res.status(401).json({ message: 'Not authorized to view this booking' });
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update booking status
// @route   PUT /api/bookings/:id/status
// @access  Private
export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, location } = req.body;
    
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is authorized to update this booking
    if (
      booking.ambulanceDriver.toString() !== req.user.id &&
      req.user.role !== 'ADMIN'
    ) {
      return res.status(401).json({ message: 'Not authorized to update this booking' });
    }

    // Update booking status
    booking.status = status;
    
    // If location is provided, update the route
    if (location) {
      booking.route.push({
        lat: location.lat,
        lng: location.lng,
        timestamp: new Date()
      });
    }

    await booking.save();

    // Notify relevant users via WebSocket
    const io = req.app.get('io');
    io.to(`booking_${booking._id}`).emit('booking_updated', booking);

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private
export const cancelBooking = async (req, res, next) => {
  try {
    const { reason } = req.body;
    
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is authorized to cancel this booking
    if (
      booking.user.toString() !== req.user.id &&
      booking.ambulanceDriver.toString() !== req.user.id &&
      req.user.role !== 'ADMIN'
    ) {
      return res.status(401).json({ message: 'Not authorized to cancel this booking' });
    }

    // Only allow cancellation if booking is not already completed or cancelled
    if (['COMPLETED', 'CANCELLED'].includes(booking.status)) {
      return res.status(400).json({ 
        message: `Cannot cancel a booking that is already ${booking.status.toLowerCase()}`
      });
    }

    // Update booking status
    booking.status = 'CANCELLED';
    booking.cancellationReason = reason;
    await booking.save();

    // Notify relevant users via WebSocket
    const io = req.app.get('io');
    io.to(`booking_${booking._id}`).emit('booking_cancelled', booking);

    // If driver cancelled, find a new available driver
    if (booking.ambulanceDriver.toString() === req.user.id) {
      const newDriver = await User.findOne({
        role: 'AMBULANCE_DRIVER',
        isAvailable: true,
        _id: { $ne: req.user.id }
      });

      if (newDriver) {
        booking.ambulanceDriver = newDriver._id;
        booking.status = 'ACCEPTED';
        await booking.save();
        
        // Notify new driver
        io.to(`driver_${newDriver._id}`).emit('new_booking', booking);
      }
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Helper function to calculate fare (simplified example)
function calculateFare(pickup, destination) {
  // In a real app, you would use a more sophisticated algorithm
  // that considers distance, time, and other factors
  const baseFare = 100; // Base fare in INR
  const perKmRate = 15; // Per km rate in INR
  
  // Calculate distance using Haversine formula (simplified)
  const distance = calculateDistance(
    pickup.lat, 
    pickup.lng, 
    destination.lat, 
    destination.lng
  );
  
  return baseFare + (distance * perKmRate);
}

// Helper function to calculate distance between two points using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return distance;
}

function toRad(value) {
  return value * Math.PI / 180;
}
