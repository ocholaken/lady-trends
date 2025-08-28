const express = require('express');
const auth = require('../middleware/auth');
const ARModel = require('../models/ARModel');
const Product = require('../models/Product');

const router = express.Router();

// @route   GET /api/ar/models
// @desc    Get all AR models
// @access  Public
router.get('/models', async (req, res) => {
  try {
    const { category, bodyType, limit = 20 } = req.query;

    let filter = { status: 'active' };
    if (category) filter.type = category;
    if (bodyType) filter['compatibility.bodyTypes'] = bodyType;

    const models = await ARModel.find(filter)
      .populate('product', 'name category brand images')
      .limit(parseInt(limit));

    res.json({
      models: models.map(model => ({
        id: model._id,
        name: model.name,
        type: model.type,
        product: model.product,
        dimensions: model.dimensions,
        compatibility: model.compatibility,
        performance: model.performance
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/ar/models/:id
// @desc    Get AR model by ID
// @access  Public
router.get('/models/:id', async (req, res) => {
  try {
    const model = await ARModel.findById(req.params.id)
      .populate('product', 'name category brand images');

    if (!model) {
      return res.status(404).json({ message: 'AR model not found' });
    }

    res.json({
      id: model._id,
      name: model.name,
      type: model.type,
      product: model.product,
      modelFile: model.modelFile,
      textures: model.textures,
      materials: model.materials,
      dimensions: model.dimensions,
      positioning: model.positioning,
      bodyMapping: model.bodyMapping,
      compatibility: model.compatibility,
      performance: model.performance
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'AR model not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ar/models
// @desc    Create new AR model (Admin only)
// @access  Private
router.post('/models', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const arModel = new ARModel(req.body);
    await arModel.save();

    res.status(201).json(arModel);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/ar/models/:id
// @desc    Update AR model (Admin only)
// @access  Private
router.put('/models/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const arModel = await ARModel.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!arModel) {
      return res.status(404).json({ message: 'AR model not found' });
    }

    res.json(arModel);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'AR model not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE /api/ar/models/:id
// @desc    Delete AR model (Admin only)
// @access  Private
router.delete('/models/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const arModel = await ARModel.findById(req.params.id);
    if (!arModel) {
      return res.status(404).json({ message: 'AR model not found' });
    }

    arModel.status = 'inactive';
    await arModel.save();

    res.json({ message: 'AR model deleted successfully' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'AR model not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ar/body-scan
// @desc    Process body scan for AR fitting
// @access  Private
router.post('/body-scan', auth, async (req, res) => {
  try {
    const { scanData, bodyType, measurements } = req.body;

    // Process body scan data (simplified - would use computer vision in production)
    const processedData = {
      bodyType: bodyType || 'average',
      measurements: measurements || {},
      confidence: 0.85,
      scanQuality: 'good'
    };

    // Find compatible AR models
    const compatibleModels = await ARModel.find({
      status: 'active',
      'compatibility.bodyTypes': processedData.bodyType
    }).populate('product', 'name category brand');

    res.json({
      scanResults: processedData,
      compatibleModels: compatibleModels.map(model => ({
        id: model._id,
        name: model.name,
        product: model.product,
        compatibility: model.compatibility,
        confidence: calculateCompatibilityScore(processedData, model)
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ar/fit-test
// @desc    Test AR model fitting
// @access  Private
router.post('/fit-test', auth, async (req, res) => {
  try {
    const { modelId, userMeasurements, bodyType } = req.body;

    const arModel = await ARModel.findById(modelId);
    if (!arModel) {
      return res.status(404).json({ message: 'AR model not found' });
    }

    // Calculate fit score based on measurements and model compatibility
    const fitScore = calculateFitScore(userMeasurements, arModel, bodyType);

    // Update model usage statistics
    arModel.usage.tryOnCount += 1;
    arModel.usage.lastUsed = new Date();
    await arModel.save();

    res.json({
      fitScore,
      recommendations: getFitRecommendations(fitScore, arModel),
      modelInfo: {
        id: arModel._id,
        name: arModel.name,
        dimensions: arModel.dimensions,
        positioning: arModel.positioning
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/ar/analytics
// @desc    Get AR usage analytics (Admin only)
// @access  Private
router.get('/analytics', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { period = 'month' } = req.query;

    // Get AR usage statistics
    const totalModels = await ARModel.countDocuments({ status: 'active' });
    const totalTryOns = await ARModel.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, total: { $sum: '$usage.tryOnCount' } } }
    ]);

    const topModels = await ARModel.find({ status: 'active' })
      .sort({ 'usage.tryOnCount': -1 })
      .limit(10)
      .populate('product', 'name category brand');

    const analytics = {
      totalModels,
      totalTryOns: totalTryOns.length > 0 ? totalTryOns[0].total : 0,
      topModels: topModels.map(model => ({
        id: model._id,
        name: model.name,
        product: model.product,
        tryOnCount: model.usage.tryOnCount,
        averageRating: model.usage.averageRating
      })),
      period
    };

    res.json(analytics);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Helper functions
function calculateCompatibilityScore(userData, arModel) {
  let score = 0.5; // Base score

  // Body type compatibility
  if (arModel.compatibility.bodyTypes.includes(userData.bodyType)) {
    score += 0.3;
  }

  // Size compatibility (if measurements provided)
  if (userData.measurements && arModel.dimensions) {
    const sizeMatch = checkSizeCompatibility(userData.measurements, arModel.dimensions);
    score += sizeMatch * 0.2;
  }

  return Math.min(score, 1.0);
}

function calculateFitScore(userMeasurements, arModel, bodyType) {
  let score = 0.5;

  // Body type match
  if (arModel.compatibility.bodyTypes.includes(bodyType)) {
    score += 0.2;
  }

  // Measurement compatibility
  if (userMeasurements && arModel.dimensions) {
    const measurementScore = checkMeasurementCompatibility(userMeasurements, arModel.dimensions);
    score += measurementScore * 0.3;
  }

  return Math.min(score, 1.0);
}

function checkSizeCompatibility(userMeasurements, modelDimensions) {
  // Simplified size compatibility check
  // In production, this would use more sophisticated algorithms
  return 0.8; // Placeholder
}

function checkMeasurementCompatibility(userMeasurements, modelDimensions) {
  // Simplified measurement compatibility check
  // In production, this would use more sophisticated algorithms
  return 0.7; // Placeholder
}

function getFitRecommendations(fitScore, arModel) {
  const recommendations = [];

  if (fitScore < 0.6) {
    recommendations.push('Consider trying a different size or style');
    recommendations.push('Check if this model is compatible with your body type');
  } else if (fitScore < 0.8) {
    recommendations.push('Good fit, but may need minor adjustments');
    recommendations.push('Consider similar styles for better fit');
  } else {
    recommendations.push('Excellent fit! This model is perfect for you');
    recommendations.push('Consider exploring similar styles in this category');
  }

  return recommendations;
}

module.exports = router; 