import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  ambulanceDriver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  hospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  pickupLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    },
    address: String,
    city: String,
    state: String,
    pincode: String
  },
  destination: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    },
    name: String,
    address: String,
    city: String,
    state: String,
    pincode: String
  },
  patientDetails: {
    name: String,
    age: Number,
    gender: String,
    condition: String,
    notes: String
  },
  status: {
    type: String,
    enum: [
      'REQUESTED',
      'ACCEPTED',
      'AMBULANCE_DISPATCHED',
      'PICKED_UP',
      'AT_HOSPITAL',
      'COMPLETED',
      'CANCELLED'
    ],
    default: 'REQUESTED'
  },
  estimatedTime: Number, // in minutes
  distance: Number, // in kilometers
  fare: {
    type: Number,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED'],
    default: 'PENDING'
  },
  paymentMethod: String,
  paymentId: String,
  route: {
    type: [{
      lat: Number,
      lng: Number,
      timestamp: Date
    }],
    default: []
  },
  emergencyContacts: [{
    name: String,
    phone: String,
    relation: String
  }],
  cancellationReason: String,
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  feedback: String
}, {
  timestamps: true
});

// Create 2dsphere index for geospatial queries
bookingSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
bookingSchema.index({ 'destination.coordinates': '2dsphere' });

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
