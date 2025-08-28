const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      phone,
      preferences,
      bodyMeasurements,
      arProfile,
      addresses
    } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };
    if (bodyMeasurements) user.bodyMeasurements = { ...user.bodyMeasurements, ...bodyMeasurements };
    if (arProfile) user.arProfile = { ...user.arProfile, ...arProfile };
    if (addresses) user.addresses = addresses;

    await user.save();

    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/users/preferences
// @desc    Update user preferences
// @access  Private
router.put('/preferences', auth, async (req, res) => {
  try {
    const { style, colors, sizes, brands, priceRange, categories } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (style) user.preferences.style = style;
    if (colors) user.preferences.colors = colors;
    if (sizes) user.preferences.sizes = sizes;
    if (brands) user.preferences.brands = brands;
    if (priceRange) user.preferences.priceRange = priceRange;
    if (categories) user.preferences.categories = categories;

    await user.save();

    res.json(user.preferences);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/users/body-measurements
// @desc    Update user body measurements
// @access  Private
router.put('/body-measurements', auth, async (req, res) => {
  try {
    const {
      height,
      weight,
      bust,
      waist,
      hips,
      shoulder,
      inseam,
      shoeSize
    } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (height !== undefined) user.bodyMeasurements.height = height;
    if (weight !== undefined) user.bodyMeasurements.weight = weight;
    if (bust !== undefined) user.bodyMeasurements.bust = bust;
    if (waist !== undefined) user.bodyMeasurements.waist = waist;
    if (hips !== undefined) user.bodyMeasurements.hips = hips;
    if (shoulder !== undefined) user.bodyMeasurements.shoulder = shoulder;
    if (inseam !== undefined) user.bodyMeasurements.inseam = inseam;
    if (shoeSize !== undefined) user.bodyMeasurements.shoeSize = shoeSize;

    await user.save();

    res.json(user.bodyMeasurements);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/users/ar-profile
// @desc    Update user AR profile
// @access  Private
router.put('/ar-profile', auth, async (req, res) => {
  try {
    const { faceShape, skinTone, hairColor, bodyType, preferences } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (faceShape) user.arProfile.faceShape = faceShape;
    if (skinTone) user.arProfile.skinTone = skinTone;
    if (hairColor) user.arProfile.hairColor = hairColor;
    if (bodyType) user.arProfile.bodyType = bodyType;
    if (preferences) user.arProfile.preferences = preferences;

    await user.save();

    res.json(user.arProfile);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/users/addresses
// @desc    Add new address
// @access  Private
router.post('/addresses', auth, async (req, res) => {
  try {
    const { type, street, city, state, zipCode, country, isDefault } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If this is the default address, unset others
    if (isDefault) {
      user.addresses.forEach(addr => addr.isDefault = false);
    }

    const newAddress = {
      type,
      street,
      city,
      state,
      zipCode,
      country,
      isDefault: isDefault || false
    };

    user.addresses.push(newAddress);
    await user.save();

    res.json(newAddress);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/users/addresses/:id
// @desc    Update address
// @access  Private
router.put('/addresses/:id', auth, async (req, res) => {
  try {
    const { type, street, city, state, zipCode, country, isDefault } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const addressIndex = user.addresses.findIndex(addr => addr._id.toString() === req.params.id);
    if (addressIndex === -1) {
      return res.status(404).json({ message: 'Address not found' });
    }

    // If this is the default address, unset others
    if (isDefault) {
      user.addresses.forEach(addr => addr.isDefault = false);
    }

    user.addresses[addressIndex] = {
      ...user.addresses[addressIndex],
      type,
      street,
      city,
      state,
      zipCode,
      country,
      isDefault: isDefault || false
    };

    await user.save();

    res.json(user.addresses[addressIndex]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   DELETE /api/users/addresses/:id
// @desc    Delete address
// @access  Private
router.delete('/addresses/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const addressIndex = user.addresses.findIndex(addr => addr._id.toString() === req.params.id);
    if (addressIndex === -1) {
      return res.status(404).json({ message: 'Address not found' });
    }

    user.addresses.splice(addressIndex, 1);
    await user.save();

    res.json({ message: 'Address deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/users/admin/all
// @desc    Get all users (Admin only)
// @access  Private
router.get('/admin/all', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { page = 1, limit = 20, role, search } = req.query;

    let filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(filter);

    res.json({
      users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalUsers: total,
        hasNext: skip + users.length < total,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/users/admin/:id/role
// @desc    Update user role (Admin only)
// @access  Private
router.put('/admin/:id/role', auth, async (req, res) => {
  try {
    const adminUser = await User.findById(req.user.id);
    if (adminUser.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { role } = req.body;
    if (!['customer', 'admin', 'affiliate'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   GET /api/users/affiliate-stats
// @desc    Get affiliate statistics
// @access  Private (Affiliate only)
router.get('/affiliate-stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'affiliate') {
      return res.status(403).json({ message: 'Access denied. Affiliate role required.' });
    }

    const stats = {
      totalEarnings: user.affiliate.commissionEarned,
      totalReferrals: user.affiliate.referrals.length,
      affiliateCode: user.affiliate.code,
      recentReferrals: user.affiliate.referrals.slice(-5)
    };

    res.json(stats);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router; 