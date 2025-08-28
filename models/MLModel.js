const mongoose = require('mongoose');

const mlModelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['collaborative_filtering', 'content_based', 'hybrid', 'deep_learning'],
    required: true
  },
  version: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['training', 'active', 'inactive', 'error'],
    default: 'training'
  },
  algorithm: {
    name: String,
    parameters: mongoose.Schema.Types.Mixed,
    hyperparameters: mongoose.Schema.Types.Mixed
  },
  training: {
    startDate: Date,
    endDate: Date,
    duration: Number,
    epochs: Number,
    batchSize: Number,
    learningRate: Number,
    loss: Number,
    accuracy: Number,
    validationAccuracy: Number
  },
  data: {
    trainingSize: Number,
    validationSize: Number,
    testSize: Number,
    features: [String],
    targetVariable: String,
    lastUpdated: Date
  },
  performance: {
    precision: Number,
    recall: Number,
    f1Score: Number,
    auc: Number,
    mse: Number,
    mae: Number
  },
  deployment: {
    endpoint: String,
    apiKey: String,
    lastDeployed: Date,
    version: String,
    environment: String
  },
  recommendations: {
    totalGenerated: { type: Number, default: 0 },
    successful: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    averageConfidence: { type: Number, default: 0 },
    lastUsed: Date
  },
  userSegments: [{
    name: String,
    criteria: mongoose.Schema.Types.Mixed,
    performance: {
      precision: Number,
      recall: Number,
      f1Score: Number
    }
  }],
  productCategories: [{
    category: String,
    performance: {
      precision: Number,
      recall: Number,
      f1Score: Number
    }
  }],
  metadata: {
    description: String,
    author: String,
    tags: [String],
    documentation: String,
    requirements: [String]
  }
}, {
  timestamps: true
});

// Indexes
mlModelSchema.index({ type: 1 });
mlModelSchema.index({ status: 1 });
mlModelSchema.index({ version: 1 });
mlModelSchema.index({ 'training.endDate': 1 });

module.exports = mongoose.model('MLModel', mlModelSchema); 