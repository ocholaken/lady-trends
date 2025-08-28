const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  phone: {
    type: String,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    enum: ['customer', 'admin', 'affiliate'],
    default: 'customer'
  },
  preferences: {
    style: [String],
    colors: [String],
    sizes: [String],
    brands: [String],
    priceRange: {
      min: Number,
      max: Number
    },
    categories: [String]
  },
  bodyMeasurements: {
    height: Number,
    weight: Number,
    bust: Number,
    waist: Number,
    hips: Number,
    shoulder: Number,
    inseam: Number,
    shoeSize: Number
  },
  arProfile: {
    faceShape: String,
    skinTone: String,
    hairColor: String,
    bodyType: String,
    preferences: [String]
  },
  mlProfile: {
    purchaseHistory: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      rating: Number,
      date: Date
    }],
    viewedProducts: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      viewCount: Number,
      lastViewed: Date
    }],
    searchHistory: [{
      query: String,
      date: Date
    }],
    stylePreferences: [{
      style: String,
      confidence: Number
    }]
  },
  addresses: [{
    type: {
      type: String,
      enum: ['home', 'work', 'other'],
      default: 'home'
    },
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
    isDefault: Boolean
  }],
  paymentMethods: [{
    type: String,
    last4: String,
    brand: String,
    isDefault: Boolean
  }],
  affiliate: {
    code: String,
    commissionEarned: { type: Number, default: 0 },
    referrals: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      date: Date,
      commission: Number
    }]
  },
  isActive: {
    type: Boolean,
    default: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    token: String,
    expiresAt: Date
  },
  passwordResetToken: {
    token: String,
    expiresAt: Date
  },
  twoFactorAuth: {
    enabled: { type: Boolean, default: false },
    secret: String,
    backupCodes: [String],
    tempCode: String,
    tempCodeExpiry: Date
  },
  lastLogin: Date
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

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to get full name
userSchema.methods.getFullName = function() {
  return `${this.firstName} ${this.lastName}`;
};

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ 'preferences.style': 1 });
userSchema.index({ 'mlProfile.stylePreferences.style': 1 });

module.exports = mongoose.model('User', userSchema); 