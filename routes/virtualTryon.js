const express = require('express');
const auth = require('../middleware/auth');
const ARModel = require('../models/ARModel');
const Product = require('../models/Product');
const User = require('../models/User');

const router = express.Router();

// @route   GET /api/virtual-tryon/products
// @desc    Get products with AR models
// @access  Public
router.get('/products', async (req, res) => {
  try {
    const products = await Product.find({
      'arModel.compatible': true,
      status: 'active'
    }).populate('arModel');

    res.json(products);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/virtual-tryon/product/:id
// @desc    Get AR model for specific product
// @access  Public
router.get('/product/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('arModel')
      .select('name arModel mlFeatures');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (!product.arModel || !product.arModel.compatible) {
      return res.status(400).json({ message: 'AR model not available for this product' });
    }

    res.json({
      product: {
        id: product._id,
        name: product.name,
        arModel: product.arModel,
        mlFeatures: product.mlFeatures
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/virtual-tryon/try-on
// @desc    Record virtual try-on session
// @access  Private
router.post('/try-on', auth, async (req, res) => {
  try {
    const { productId, confidence, duration, arFeatures } = req.body;

    // Update product AR usage
    const arModel = await ARModel.findOne({ product: productId });
    if (arModel) {
      arModel.usage.tryOnCount += 1;
      arModel.usage.lastUsed = new Date();
      await arModel.save();
    }

    // Update user ML profile
    const user = await User.findById(req.user.id);
    if (user) {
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

      await user.save();
    }

    res.json({ message: 'Try-on session recorded successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/virtual-tryon/body-scan
// @desc    Process body measurements for AR fitting
// @access  Private
router.post('/body-scan', auth, async (req, res) => {
  try {
    const { measurements, bodyType, skinTone, faceShape } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update user body measurements and AR profile
    user.bodyMeasurements = { ...user.bodyMeasurements, ...measurements };
    user.arProfile = { ...user.arProfile, bodyType, skinTone, faceShape };

    await user.save();

    // Find compatible products based on body type
    const compatibleProducts = await Product.find({
      'arModel.compatibility.bodyTypes': bodyType,
      status: 'active'
    }).limit(10);

    res.json({
      message: 'Body scan completed successfully',
      compatibleProducts: compatibleProducts.map(p => ({
        id: p._id,
        name: p.name,
        category: p.category,
        arModel: p.arModel
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/virtual-tryon/recommendations
// @desc    Get personalized AR recommendations
// @access  Private
router.get('/recommendations', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { bodyType, preferences, size } = user.arProfile;

    // Find products compatible with user's body type and preferences
    let query = {
      status: 'active',
      'arModel.compatible': true
    };

    if (bodyType) {
      query['arModel.compatibility.bodyTypes'] = bodyType;
    }

    if (preferences && preferences.length > 0) {
      query['mlFeatures.style'] = { $in: preferences };
    }

    if (size) {
      query['sizes.name'] = size;
    }

    const recommendations = await Product.find(query)
      .populate('arModel')
      .limit(20);

    res.json({
      recommendations: recommendations.map(p => ({
        id: p._id,
        name: p.name,
        category: p.category,
        price: p.price,
        arModel: p.arModel,
        confidence: 0.85 // This would be calculated by ML model
      }))
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/virtual-tryon/feedback
// @desc    Submit feedback on AR try-on experience
// @access  Private
router.post('/feedback', auth, async (req, res) => {
  try {
    const { productId, rating, feedback, arQuality, fitAccuracy } = req.body;

    // Update AR model rating
    const arModel = await ARModel.findOne({ product: productId });
    if (arModel) {
      const currentRating = arModel.usage.averageRating;
      const totalRatings = arModel.usage.tryOnCount;
      
      arModel.usage.averageRating = 
        ((currentRating * (totalRatings - 1)) + rating) / totalRatings;
      
      await arModel.save();
    }

    // Update product rating
    const product = await Product.findById(productId);
    if (product) {
      const currentRating = product.ratings.average;
      const totalRatings = product.ratings.count;
      
      product.ratings.average = 
        ((currentRating * totalRatings) + rating) / (totalRatings + 1);
      product.ratings.count += 1;
      
      await product.save();
    }

    res.json({ message: 'Feedback submitted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router; 