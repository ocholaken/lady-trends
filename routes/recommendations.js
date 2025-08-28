const express = require('express');
const auth = require('../middleware/auth');
const Product = require('../models/Product');
const User = require('../models/User');
const MLModel = require('../models/MLModel');

const router = express.Router();

// @route   GET /api/recommendations/personalized
// @desc    Get personalized product recommendations
// @access  Private
router.get('/personalized', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { preferences, bodyMeasurements, mlProfile } = user;
    
    // Build recommendation query based on user preferences
    let query = { status: 'active' };
    
    // Filter by user preferences
    if (preferences.style && preferences.style.length > 0) {
      query['mlFeatures.style'] = { $in: preferences.style };
    }
    
    if (preferences.colors && preferences.colors.length > 0) {
      query['colors.name'] = { $in: preferences.colors };
    }
    
    if (preferences.brands && preferences.brands.length > 0) {
      query.brand = { $in: preferences.brands };
    }
    
    if (preferences.priceRange) {
      query.price = {
        $gte: preferences.priceRange.min || 0,
        $lte: preferences.priceRange.max || 999999
      };
    }

    // Get recommendations based on ML profile
    const recommendations = await getMLRecommendations(user, query);
    
    res.json({
      recommendations: recommendations.slice(0, 20),
      userPreferences: preferences,
      confidence: calculateConfidence(user)
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/recommendations/similar/:productId
// @desc    Get similar products based on ML analysis
// @access  Public
router.get('/similar/:productId', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Find similar products based on ML features
    const similarProducts = await Product.find({
      _id: { $ne: product._id },
      status: 'active',
      $or: [
        { 'mlFeatures.style': product.mlFeatures.style },
        { category: product.category },
        { brand: product.brand },
        { tags: { $in: product.tags } }
      ]
    }).limit(12);

    res.json({
      similarProducts: similarProducts.map(p => ({
        id: p._id,
        name: p.name,
        price: p.price,
        category: p.category,
        brand: p.brand,
        similarity: calculateSimilarity(product, p)
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/recommendations/trending
// @desc    Get trending products based on ML analysis
// @access  Public
router.get('/trending', async (req, res) => {
  try {
    const trendingProducts = await Product.find({
      status: 'active',
      trending: true
    })
    .sort({ 'ratings.average': -1, 'ratings.count': -1 })
    .limit(20);

    res.json({
      trendingProducts: trendingProducts.map(p => ({
        id: p._id,
        name: p.name,
        price: p.price,
        category: p.category,
        brand: p.brand,
        rating: p.ratings.average,
        reviewCount: p.ratings.count,
        trendScore: calculateTrendScore(p)
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/recommendations/occasion/:occasion
// @desc    Get products for specific occasion
// @access  Public
router.get('/occasion/:occasion', async (req, res) => {
  try {
    const { occasion } = req.params;
    const { style, priceRange, bodyType } = req.query;

    let query = {
      status: 'active',
      'mlFeatures.occasion': occasion
    };

    if (style) {
      query['mlFeatures.style'] = style;
    }

    if (priceRange) {
      const [min, max] = priceRange.split('-');
      query.price = {
        $gte: parseInt(min) || 0,
        $lte: parseInt(max) || 999999
      };
    }

    if (bodyType) {
      query['arModel.compatibility.bodyTypes'] = bodyType;
    }

    const products = await Product.find(query)
      .populate('arModel')
      .limit(30);

    res.json({
      occasion,
      products: products.map(p => ({
        id: p._id,
        name: p.name,
        price: p.price,
        category: p.category,
        brand: p.brand,
        arModel: p.arModel,
        confidence: calculateOccasionConfidence(p, occasion)
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/recommendations/feedback
// @desc    Submit feedback on recommendations
// @access  Private
router.post('/feedback', auth, async (req, res) => {
  try {
    const { productId, action, rating, feedback } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update user ML profile based on feedback
    if (action === 'purchase') {
      user.mlProfile.purchaseHistory.push({
        product: productId,
        rating: rating || 5,
        date: new Date()
      });
    } else if (action === 'view') {
      const existingProduct = user.mlProfile.viewedProducts.find(
        p => p.product.toString() === productId
      );

      if (existingProduct) {
        existingProduct.viewCount += 1;
        existingProduct.lastViewed = new Date();
      } else {
        user.mlProfile.viewedProducts.push({
          product: productId,
          viewCount: 1,
          lastViewed: new Date()
        });
      }
    }

    await user.save();

    res.json({ message: 'Feedback recorded successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Helper functions for ML recommendations
async function getMLRecommendations(user, baseQuery) {
  try {
    // Get active ML model
    const mlModel = await MLModel.findOne({ status: 'active' });
    
    if (!mlModel) {
      // Fallback to basic recommendations
      return await Product.find(baseQuery).limit(20);
    }

    // Apply ML-based filtering
    let recommendations = await Product.find(baseQuery);
    
    // Sort by ML confidence score
    recommendations = recommendations.map(product => ({
      ...product.toObject(),
      confidence: calculateProductConfidence(product, user)
    }));

    return recommendations.sort((a, b) => b.confidence - a.confidence);
  } catch (error) {
    console.error('ML recommendation error:', error);
    // Fallback to basic recommendations
    return await Product.find(baseQuery).limit(20);
  }
}

function calculateProductConfidence(product, user) {
  let confidence = 0.5; // Base confidence

  // Style preference match
  if (user.preferences.style && product.mlFeatures.style) {
    if (user.preferences.style.includes(product.mlFeatures.style)) {
      confidence += 0.2;
    }
  }

  // Brand preference match
  if (user.preferences.brands && user.preferences.brands.includes(product.brand)) {
    confidence += 0.15;
  }

  // Price range match
  if (user.preferences.priceRange) {
    const { min, max } = user.preferences.priceRange;
    if (product.price >= min && product.price <= max) {
      confidence += 0.1;
    }
  }

  // Body type compatibility
  if (user.arProfile.bodyType && product.arModel && product.arModel.compatibility) {
    if (product.arModel.compatibility.bodyTypes.includes(user.arProfile.bodyType)) {
      confidence += 0.15;
    }
  }

  return Math.min(confidence, 1.0);
}

function calculateSimilarity(product1, product2) {
  let similarity = 0;

  // Category similarity
  if (product1.category === product2.category) similarity += 0.3;
  
  // Brand similarity
  if (product1.brand === product2.brand) similarity += 0.25;
  
  // Style similarity
  if (product1.mlFeatures.style === product2.mlFeatures.style) similarity += 0.25;
  
  // Price similarity (within 20% range)
  const priceDiff = Math.abs(product1.price - product2.price) / Math.max(product1.price, product2.price);
  if (priceDiff <= 0.2) similarity += 0.2;

  return similarity;
}

function calculateTrendScore(product) {
  const ratingWeight = 0.4;
  const reviewCountWeight = 0.3;
  const recencyWeight = 0.3;

  const ratingScore = product.ratings.average / 5;
  const reviewScore = Math.min(product.ratings.count / 100, 1);
  const recencyScore = 1 - (Date.now() - product.createdAt) / (30 * 24 * 60 * 60 * 1000);

  return (ratingScore * ratingWeight) + (reviewScore * reviewCountWeight) + (recencyScore * recencyWeight);
}

function calculateOccasionConfidence(product, occasion) {
  let confidence = 0.5;

  if (product.mlFeatures.occasion && product.mlFeatures.occasion.includes(occasion)) {
    confidence += 0.3;
  }

  if (product.ratings.average > 4) {
    confidence += 0.2;
  }

  return Math.min(confidence, 1.0);
}

function calculateConfidence(user) {
  let confidence = 0.5;

  if (user.preferences.style && user.preferences.style.length > 0) confidence += 0.2;
  if (user.bodyMeasurements.height) confidence += 0.15;
  if (user.mlProfile.purchaseHistory.length > 0) confidence += 0.15;

  return Math.min(confidence, 1.0);
}

module.exports = router; 