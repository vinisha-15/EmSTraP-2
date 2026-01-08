import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['USER', 'AMBULANCE_DRIVER', 'HOSPITAL_STAFF', 'POLICE', 'ADMIN'],
    default: 'USER'
  },
  phone: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        default: [0, 0]
      }
    }
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  vehicleDetails: {
<<<<<<< HEAD
    registrationNumber: String,
    model: String,
    vehicleType: String
=======
    registrationNumber: {
      type: String,
      required: function() {
        return this.role === 'AMBULANCE_DRIVER';
      }
    },
    model: {
      type: String,
      required: function() {
        return this.role === 'AMBULANCE_DRIVER';
      }
    },
    vehicleType: {
      type: String,
      required: function() {
        return this.role === 'AMBULANCE_DRIVER';
      }
    }
>>>>>>> 6a776fe992dd720e2068d953598c466b6def9fbf
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Create 2dsphere index for location-based queries
userSchema.index({ 'address.location': '2dsphere' });

const User = mongoose.model('User', userSchema);
export default User;
