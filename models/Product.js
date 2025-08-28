const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  originalPrice: {
    type: Number,
    min: 0
  },
  category: {
    type: String,
    required: true,
    enum: ['dresses', 'tops', 'bottoms', 'outerwear', 'accessories', 'shoes', 'bags']
  },
  subcategory: {
    type: String,
    required: true
  },
  brand: {
    type: String,
    required: true
  },
  images: [{
    url: String,
    alt: String,
    isAR: { type: Boolean, default: false }
  }],
  sizes: [{
    name: String,
    stock: Number,
    available: Boolean
  }],
  colors: [{
    name: String,
    hex: String,
    stock: Number
  }],
  tags: [String],
  features: [String],
  materials: [String],
  care: [String],
  measurements: {
    length: Number,
    waist: Number,
    bust: Number,
    hips: Number,
    shoulder: Number
  },
  arModel: {
    url: String,
    format: String,
    compatible: Boolean
  },
  mlFeatures: {
    style: String,
    occasion: [String],
    season: [String],
    bodyType: [String],
    ageGroup: [String]
  },
  ratings: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  reviews: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rating: Number,
    comment: String,
    date: { type: Date, default: Date.now }
  }],
  commission: {
    percentage: { type: Number, default: 10 },
    type: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'out_of_stock'],
    default: 'active'
  },
  featured: {
    type: Boolean,
    default: false
  },
  trending: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for better performance
productSchema.index({ category: 1, subcategory: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ 'mlFeatures.style': 1 });
productSchema.index({ price: 1 });
productSchema.index({ featured: 1, trending: 1 });

module.exports = mongoose.model('Product', productSchema); 