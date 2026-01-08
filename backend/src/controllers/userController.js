import User from '../models/User.js';
import Booking from '../models/Booking.js';
import { validationResult } from 'express-validator';

// @desc    Get all users (for admin)
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password');
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, phone, address } = req.body;
    
    // Build profile fields
    const profileFields = {};
    if (name) profileFields.name = name;
    if (phone) profileFields.phone = phone;
    if (address) {
      profileFields.address = {
        ...req.user.address,
        ...address,
        location: address.coordinates ? {
          type: 'Point',
          coordinates: [
            parseFloat(address.coordinates.lng),
            parseFloat(address.coordinates.lat)
          ]
        } : req.user.address?.location
      };
    }

    // Update user
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: profileFields },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user availability (for drivers)
// @route   PUT /api/users/availability
// @access  Private/Driver
export const updateAvailability = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;
    
    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({ message: 'Availability status is required and must be a boolean' });
    }

    // Only drivers can update their availability
    if (req.user.role !== 'AMBULANCE_DRIVER') {
      return res.status(403).json({ message: 'Only drivers can update their availability' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { isAvailable },
      { new: true, runValidators: true }
    ).select('-password');

    // Notify about availability change
    const io = req.app.get('io');
    io.emit('driver_availability', { 
      driverId: user._id, 
      isAvailable: user.isAvailable 
    });

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get nearby drivers
// @route   GET /api/users/drivers/nearby
// @access  Private
export const getNearbyDrivers = async (req, res, next) => {
  try {
    const { lng, lat, maxDistance = 10000 } = req.query; // maxDistance in meters
    
    if (!lng || !lat) {
      return res.status(400).json({ message: 'Please provide longitude and latitude' });
    }

    const drivers = await User.find({
      role: 'AMBULANCE_DRIVER',
      isAvailable: true,
      'address.location': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseInt(maxDistance)
        }
      }
    }).select('-password');

    res.json({
      success: true,
      count: drivers.length,
      data: drivers
    });
  } catch (error) {
    console.error('Get nearby drivers error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user statistics (for dashboard)
// @route   GET /api/users/stats
// @access  Private
export const getUserStats = async (req, res, next) => {
  try {
    let stats = {};
    
    if (req.user.role === 'USER') {
      const [totalBookings, completedBookings, cancelledBookings] = await Promise.all([
        Booking.countDocuments({ user: req.user.id }),
        Booking.countDocuments({ 
          user: req.user.id, 
          status: 'COMPLETED' 
        }),
        Booking.countDocuments({ 
          user: req.user.id, 
          status: 'CANCELLED' 
        })
      ]);
      
      stats = {
        totalBookings,
        completedBookings,
        cancelledBookings,
        completionRate: totalBookings > 0 
          ? Math.round((completedBookings / totalBookings) * 100) 
          : 0
      };
    } 
    
    else if (req.user.role === 'AMBULANCE_DRIVER') {
      const [totalTrips, completedTrips, rating] = await Promise.all([
        Booking.countDocuments({ ambulanceDriver: req.user.id }),
        Booking.countDocuments({ 
          ambulanceDriver: req.user.id, 
          status: 'COMPLETED' 
        }),
        Booking.aggregate([
          {
            $match: { 
              ambulanceDriver: req.user._id,
              rating: { $exists: true, $gt: 0 }
            }
          },
          {
            $group: {
              _id: null,
              averageRating: { $avg: '$rating' }
            }
          }
        ])
      ]);
      
      stats = {
        totalTrips,
        completedTrips,
        averageRating: rating[0]?.averageRating ? Math.round(rating[0].averageRating * 10) / 10 : 0,
        availability: req.user.isAvailable ? 'Available' : 'Not Available'
      };
    }
    
    else if (req.user.role === 'ADMIN') {
      const [
        totalUsers, 
        totalDrivers, 
        totalHospitals, 
        totalBookings,
        activeBookings
      ] = await Promise.all([
        User.countDocuments({ role: 'USER' }),
        User.countDocuments({ role: 'AMBULANCE_DRIVER' }),
        User.countDocuments({ role: 'HOSPITAL_STAFF' }),
        Booking.countDocuments(),
        Booking.countDocuments({ 
          status: { $in: ['REQUESTED', 'ACCEPTED', 'PICKED_UP'] } 
        })
      ]);
      
      stats = {
        totalUsers,
        totalDrivers,
        totalHospitals,
        totalBookings,
        activeBookings
      };
    }
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
