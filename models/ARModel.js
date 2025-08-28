const mongoose = require('mongoose');

const arModelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  type: {
    type: String,
    enum: ['clothing', 'accessory', 'shoe', 'bag'],
    required: true
  },
  modelFile: {
    url: String,
    format: String, // gltf, glb, obj, fbx
    size: Number,
    version: String
  },
  textures: [{
    type: String, // diffuse, normal, specular, etc.
    url: String,
    size: Number
  }],
  materials: [{
    name: String,
    properties: {
      color: String,
      metallic: Number,
      roughness: Number,
      opacity: Number
    }
  }],
  dimensions: {
    width: Number,
    height: Number,
    depth: Number,
    scale: Number
  },
  positioning: {
    offsetX: { type: Number, default: 0 },
    offsetY: { type: Number, default: 0 },
    offsetZ: { type: Number, default: 0 },
    rotationX: { type: Number, default: 0 },
    rotationY: { type: Number, default: 0 },
    rotationZ: { type: Number, default: 0 }
  },
  bodyMapping: {
    chest: { x: Number, y: Number, z: Number },
    waist: { x: Number, y: Number, z: Number },
    hips: { x: Number, y: Number, z: Number },
    shoulders: { x: Number, y: Number, z: Number }
  },
  compatibility: {
    bodyTypes: [String],
    sizes: [String],
    skinTones: [String],
    ageGroups: [String]
  },
  performance: {
    polygonCount: Number,
    textureSize: Number,
    loadTime: Number,
    frameRate: Number
  },
  metadata: {
    creator: String,
    creationDate: Date,
    lastModified: Date,
    version: String,
    description: String
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'processing', 'error'],
    default: 'active'
  },
  usage: {
    tryOnCount: { type: Number, default: 0 },
    lastUsed: Date,
    averageRating: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Indexes
arModelSchema.index({ product: 1 });
arModelSchema.index({ type: 1 });
arModelSchema.index({ 'compatibility.bodyTypes': 1 });
arModelSchema.index({ status: 1 });

module.exports = mongoose.model('ARModel', arModelSchema); 