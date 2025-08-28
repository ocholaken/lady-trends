const express = require('express');
const auth = require('../middleware/auth');
const MLModel = require('../models/MLModel');
const User = require('../models/User');
const Product = require('../models/Product');

const router = express.Router();

// @route   GET /api/ml/models
// @desc    Get all ML models
// @access  Public
router.get('/models', async (req, res) => {
  try {
    const { type, status, limit = 20 } = req.query;

    let filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;

    const models = await MLModel.find(filter)
      .sort({ 'training.endDate': -1 })
      .limit(parseInt(limit));

    res.json({
      models: models.map(model => ({
        id: model._id,
        name: model.name,
        type: model.type,
        version: model.version,
        status: model.status,
        performance: model.performance,
        lastDeployed: model.deployment.lastDeployed
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/ml/models/:id
// @desc    Get ML model by ID
// @access  Public
router.get('/models/:id', async (req, res) => {
  try {
    const model = await MLModel.findById(req.params.id);

    if (!model) {
      return res.status(404).json({ message: 'ML model not found' });
    }

    res.json({
      id: model._id,
      name: model.name,
      type: model.type,
      version: model.version,
      status: model.status,
      algorithm: model.algorithm,
      training: model.training,
      performance: model.performance,
      deployment: model.deployment,
      recommendations: model.recommendations,
      userSegments: model.userSegments,
      productCategories: model.productCategories
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'ML model not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ml/models
// @desc    Create new ML model (Admin only)
// @access  Private
router.post('/models', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const mlModel = new MLModel(req.body);
    await mlModel.save();

    res.status(201).json(mlModel);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/ml/models/:id
// @desc    Update ML model (Admin only)
// @access  Private
router.put('/models/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const mlModel = await MLModel.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!mlModel) {
      return res.status(404).json({ message: 'ML model not found' });
    }

    res.json(mlModel);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'ML model not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ml/models/:id/train
// @desc    Train ML model (Admin only)
// @access  Private
router.post('/models/:id/train', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const mlModel = await MLModel.findById(req.params.id);
    if (!mlModel) {
      return res.status(404).json({ message: 'ML model not found' });
    }

    // Update training status
    mlModel.status = 'training';
    mlModel.training.startDate = new Date();
    await mlModel.save();

    // Simulate training process (in production, this would trigger actual ML training)
    setTimeout(async () => {
      mlModel.status = 'active';
      mlModel.training.endDate = new Date();
      mlModel.training.duration = Date.now() - mlModel.training.startDate.getTime();
      mlModel.training.accuracy = 0.87;
      mlModel.training.validationAccuracy = 0.85;
      mlModel.performance.precision = 0.86;
      mlModel.performance.recall = 0.84;
      mlModel.performance.f1Score = 0.85;
      await mlModel.save();
    }, 5000); // Simulate 5 second training

    res.json({
      message: 'Training started successfully',
      modelId: mlModel._id,
      estimatedDuration: '5 seconds'
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'ML model not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ml/models/:id/deploy
// @desc    Deploy ML model (Admin only)
// @access  Private
router.post('/models/:id/deploy', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const mlModel = await MLModel.findById(req.params.id);
    if (!mlModel) {
      return res.status(404).json({ message: 'ML model not found' });
    }

    if (mlModel.status !== 'active') {
      return res.status(400).json({ message: 'Model must be active before deployment' });
    }

    // Update deployment information
    mlModel.deployment.lastDeployed = new Date();
    mlModel.deployment.version = `v${Date.now()}`;
    mlModel.deployment.environment = 'production';
    await mlModel.save();

    res.json({
      message: 'Model deployed successfully',
      deployment: mlModel.deployment
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'ML model not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ml/predict
// @desc    Get ML prediction
// @access  Private
router.post('/predict', auth, async (req, res) => {
  try {
    const { modelType, inputData, userId } = req.body;

    // Get active ML model
    const mlModel = await MLModel.findOne({
      type: modelType,
      status: 'active'
    });

    if (!mlModel) {
      return res.status(404).json({ message: 'No active ML model found for this type' });
    }

    // Get user data for prediction
    const user = await User.findById(userId || req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate prediction based on model type
    const prediction = await generatePrediction(mlModel, user, inputData);

    // Update model usage statistics
    mlModel.recommendations.totalGenerated += 1;
    mlModel.recommendations.lastUsed = new Date();
    await mlModel.save();

    res.json({
      prediction,
      modelInfo: {
        id: mlModel._id,
        name: mlModel.name,
        type: mlModel.type,
        version: mlModel.version,
        confidence: prediction.confidence
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/ml/feedback
// @desc    Submit feedback for ML model improvement
// @access  Private
router.post('/feedback', auth, async (req, res) => {
  try {
    const { modelId, predictionId, feedback, rating, action } = req.body;

    const mlModel = await MLModel.findById(modelId);
    if (!mlModel) {
      return res.status(404).json({ message: 'ML model not found' });
    }

    // Update model performance based on feedback
    if (action === 'purchase' || action === 'positive') {
      mlModel.recommendations.successful += 1;
    } else if (action === 'negative' || action === 'skip') {
      mlModel.recommendations.failed += 1;
    }

    // Calculate new average confidence
    const totalPredictions = mlModel.recommendations.successful + mlModel.recommendations.failed;
    if (totalPredictions > 0) {
      mlModel.recommendations.averageConfidence = 
        (mlModel.recommendations.averageConfidence * (totalPredictions - 1) + rating) / totalPredictions;
    }

    await mlModel.save();

    res.json({ message: 'Feedback submitted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/ml/analytics
// @desc    Get ML analytics (Admin only)
// @access  Private
router.get('/analytics', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { period = 'month' } = req.query;

    // Get ML model statistics
    const totalModels = await MLModel.countDocuments();
    const activeModels = await MLModel.countDocuments({ status: 'active' });
    const trainingModels = await MLModel.countDocuments({ status: 'training' });

    // Get performance metrics
    const performanceStats = await MLModel.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: null,
          avgPrecision: { $avg: '$performance.precision' },
          avgRecall: { $avg: '$performance.recall' },
          avgF1Score: { $avg: '$performance.f1Score' },
          totalPredictions: { $sum: '$recommendations.totalGenerated' },
          successfulPredictions: { $sum: '$recommendations.successful' }
        }
      }
    ]);

    const analytics = {
      models: {
        total: totalModels,
        active: activeModels,
        training: trainingModels
      },
      performance: performanceStats.length > 0 ? performanceStats[0] : {},
      period
    };

    res.json(analytics);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Helper function to generate predictions
async function generatePrediction(mlModel, user, inputData) {
  let prediction = {
    confidence: 0.5,
    recommendations: [],
    reasoning: []
  };

  try {
    switch (mlModel.type) {
      case 'collaborative_filtering':
        prediction = await generateCollaborativePrediction(user, inputData);
        break;
      case 'content_based':
        prediction = await generateContentBasedPrediction(user, inputData);
        break;
      case 'hybrid':
        prediction = await generateHybridPrediction(user, inputData);
        break;
      case 'deep_learning':
        prediction = await generateDeepLearningPrediction(user, inputData);
        break;
      default:
        prediction = await generateBasicPrediction(user, inputData);
    }

    // Apply model-specific confidence adjustments
    if (mlModel.performance && mlModel.performance.f1Score) {
      prediction.confidence *= mlModel.performance.f1Score;
    }

    prediction.confidence = Math.min(prediction.confidence, 1.0);
    prediction.confidence = Math.max(prediction.confidence, 0.0);

  } catch (error) {
    console.error('Prediction generation error:', error);
    // Fallback to basic prediction
    prediction = await generateBasicPrediction(user, inputData);
  }

  return prediction;
}

async function generateCollaborativePrediction(user, inputData) {
  // Simplified collaborative filtering
  const similarUsers = await findSimilarUsers(user);
  const recommendations = await getRecommendationsFromSimilarUsers(similarUsers);
  
  return {
    confidence: 0.8,
    recommendations: recommendations.slice(0, 10),
    reasoning: ['Based on similar user preferences', 'Collaborative filtering algorithm']
  };
}

async function generateContentBasedPrediction(user, inputData) {
  // Simplified content-based filtering
  const userPreferences = user.preferences || {};
  const recommendations = await getRecommendationsByPreferences(userPreferences);
  
  return {
    confidence: 0.75,
    recommendations: recommendations.slice(0, 10),
    reasoning: ['Based on your style preferences', 'Content similarity matching']
  };
}

async function generateHybridPrediction(user, inputData) {
  // Simplified hybrid approach
  const collaborative = await generateCollaborativePrediction(user, inputData);
  const contentBased = await generateContentBasedPrediction(user, inputData);
  
  // Combine both approaches
  const combinedRecommendations = [...collaborative.recommendations, ...contentBased.recommendations];
  const uniqueRecommendations = removeDuplicates(combinedRecommendations);
  
  return {
    confidence: 0.85,
    recommendations: uniqueRecommendations.slice(0, 10),
    reasoning: ['Combined collaborative and content-based filtering', 'Hybrid recommendation approach']
  };
}

async function generateDeepLearningPrediction(user, inputData) {
  // Simplified deep learning prediction
  const userProfile = buildUserProfile(user);
  const recommendations = await getRecommendationsByDeepLearning(userProfile);
  
  return {
    confidence: 0.9,
    recommendations: recommendations.slice(0, 10),
    reasoning: ['Deep learning neural network analysis', 'Advanced pattern recognition']
  };
}

async function generateBasicPrediction(user, inputData) {
  // Basic fallback prediction
  const recommendations = await Product.find({ status: 'active' })
    .sort({ 'ratings.average': -1 })
    .limit(10);
  
  return {
    confidence: 0.6,
    recommendations: recommendations.map(p => ({
      id: p._id,
      name: p.name,
      category: p.category,
      confidence: 0.6
    })),
    reasoning: ['Popular products', 'Basic recommendation fallback']
  };
}

async function findSimilarUsers(user) {
  // Simplified similar user finding
  return await User.find({
    _id: { $ne: user._id },
    'preferences.style': { $in: user.preferences?.style || [] }
  }).limit(5);
}

async function getRecommendationsFromSimilarUsers(similarUsers) {
  // Get products liked by similar users
  const productIds = [];
  similarUsers.forEach(u => {
    if (u.mlProfile && u.mlProfile.purchaseHistory) {
      u.mlProfile.purchaseHistory.forEach(p => {
        if (p.rating >= 4) {
          productIds.push(p.product);
        }
      });
    }
  });

  const products = await Product.find({
    _id: { $in: productIds },
    status: 'active'
  });

  return products.map(p => ({
    id: p._id,
    name: p.name,
    category: p.category,
    confidence: 0.8
  }));
}

async function getRecommendationsByPreferences(preferences) {
  let query = { status: 'active' };
  
  if (preferences.style && preferences.style.length > 0) {
    query['mlFeatures.style'] = { $in: preferences.style };
  }
  
  if (preferences.categories && preferences.categories.length > 0) {
    query.category = { $in: preferences.categories };
  }

  const products = await Product.find(query).limit(10);
  
  return products.map(p => ({
    id: p._id,
    name: p.name,
    category: p.category,
    confidence: 0.75
  }));
}

function buildUserProfile(user) {
  return {
    preferences: user.preferences || {},
    bodyMeasurements: user.bodyMeasurements || {},
    arProfile: user.arProfile || {},
    purchaseHistory: user.mlProfile?.purchaseHistory || [],
    viewedProducts: user.mlProfile?.viewedProducts || []
  };
}

async function getRecommendationsByDeepLearning(userProfile) {
  // Simplified deep learning recommendation
  const products = await Product.find({ status: 'active' })
    .sort({ 'ratings.average': -1, 'ratings.count': -1 })
    .limit(10);
  
  return products.map(p => ({
    id: p._id,
    name: p.name,
    category: p.category,
    confidence: 0.9
  }));
}

function removeDuplicates(recommendations) {
  const seen = new Set();
  return recommendations.filter(rec => {
    const duplicate = seen.has(rec.id.toString());
    seen.add(rec.id.toString());
    return !duplicate;
  });
}

module.exports = router; 