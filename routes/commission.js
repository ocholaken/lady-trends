const express = require('express');
const auth = require('../middleware/auth');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');

const router = express.Router();

// @route   GET /api/commission/dashboard
// @desc    Get affiliate commission dashboard
// @access  Private (Affiliate only)
router.get('/dashboard', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'affiliate') {
      return res.status(403).json({ message: 'Access denied. Affiliate role required.' });
    }

    // Get commission statistics
    const totalEarnings = user.affiliate.commissionEarned;
    const totalReferrals = user.affiliate.referrals.length;
    
    // Get recent orders with commission
    const recentOrders = await Order.find({
      'commission.breakdown.affiliate': req.user.id
    })
    .populate('user', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .limit(10);

    // Calculate monthly earnings
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);

    const monthlyEarnings = await Order.aggregate([
      {
        $match: {
          'commission.breakdown.affiliate': user._id,
          createdAt: { $gte: currentMonth }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$commission.total' }
        }
      }
    ]);

    const monthlyTotal = monthlyEarnings.length > 0 ? monthlyEarnings[0].total : 0;

    res.json({
      dashboard: {
        totalEarnings,
        totalReferrals,
        monthlyEarnings: monthlyTotal,
        affiliateCode: user.affiliate.code,
        recentOrders: recentOrders.map(order => ({
          id: order._id,
          orderNumber: order.orderNumber,
          customer: order.user.firstName + ' ' + order.user.lastName,
          total: order.total,
          commission: order.commission.total,
          date: order.createdAt,
          status: order.status
        }))
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/commission/earnings
// @desc    Get detailed commission earnings
// @access  Private (Affiliate only)
router.get('/earnings', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'affiliate') {
      return res.status(403).json({ message: 'Access denied. Affiliate role required.' });
    }

    const { period = 'month', startDate, endDate } = req.query;

    let dateFilter = {};
    
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      };
    } else {
      const now = new Date();
      if (period === 'week') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFilter = { createdAt: { $gte: weekAgo } };
      } else if (period === 'month') {
        const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
        dateFilter = { createdAt: { $gte: monthAgo } };
      } else if (period === 'year') {
        const yearAgo = new Date(now.getFullYear(), 0, 1);
        dateFilter = { createdAt: { $gte: yearAgo } };
      }
    }

    const orders = await Order.find({
      'commission.breakdown.affiliate': req.user.id,
      ...dateFilter
    })
    .populate('user', 'firstName lastName')
    .populate('items.product', 'name category brand')
    .sort({ createdAt: -1 });

    const earnings = orders.map(order => ({
      id: order._id,
      orderNumber: order.orderNumber,
      date: order.createdAt,
      customer: order.user.firstName + ' ' + order.user.lastName,
      items: order.items.map(item => ({
        product: item.product.name,
        category: item.product.category,
        brand: item.product.brand,
        quantity: item.quantity,
        price: item.price,
        commission: item.commission.amount
      })),
      total: order.total,
      commission: order.commission.total,
      status: order.status
    }));

    const totalEarnings = earnings.reduce((sum, order) => sum + order.commission, 0);
    const totalOrders = earnings.length;

    res.json({
      period,
      startDate: dateFilter.createdAt?.$gte,
      endDate: dateFilter.createdAt?.$lte,
      summary: {
        totalEarnings,
        totalOrders,
        averageOrderValue: totalOrders > 0 ? totalEarnings / totalOrders : 0
      },
      earnings
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/commission/referrals
// @desc    Get affiliate referrals
// @access  Private (Affiliate only)
router.get('/referrals', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'affiliate') {
      return res.status(403).json({ message: 'Access denied. Affiliate role required.' });
    }

    const referrals = await User.find({
      'affiliate.referrer': req.user.id
    })
    .select('firstName lastName email createdAt')
    .sort({ createdAt: -1 });

    const referralStats = await Order.aggregate([
      {
        $match: {
          'commission.breakdown.affiliate': user._id
        }
      },
      {
        $group: {
          _id: '$user',
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$total' },
          totalCommission: { $sum: '$commission.total' }
        }
      }
    ]);

    const referralsWithStats = referrals.map(referral => {
      const stats = referralStats.find(s => s._id.toString() === referral._id.toString());
      return {
        id: referral._id,
        firstName: referral.firstName,
        lastName: referral.lastName,
        email: referral.email,
        joinedDate: referral.createdAt,
        totalOrders: stats ? stats.totalOrders : 0,
        totalSpent: stats ? stats.totalSpent : 0,
        totalCommission: stats ? stats.totalCommission : 0
      };
    });

    res.json({
      referrals: referralsWithStats,
      totalReferrals: referrals.length
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/commission/calculate
// @desc    Calculate commission for an order
// @access  Private (Admin only)
router.post('/calculate', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { orderId, affiliateCode } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const affiliate = await User.findOne({ 'affiliate.code': affiliateCode });
    if (!affiliate) {
      return res.status(404).json({ message: 'Affiliate not found' });
    }

    // Calculate commission for each item
    let totalCommission = 0;
    const commissionBreakdown = [];

    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (product && product.commission) {
        let itemCommission = 0;
        
        if (product.commission.type === 'percentage') {
          itemCommission = (item.price * item.quantity * product.commission.percentage) / 100;
        } else {
          itemCommission = product.commission.percentage * item.quantity;
        }

        item.commission = {
          amount: itemCommission,
          percentage: product.commission.percentage
        };

        totalCommission += itemCommission;
      }
    }

    // Update order with commission
    order.commission = {
      total: totalCommission,
      breakdown: [{
        affiliate: affiliate._id,
        amount: totalCommission,
        percentage: 10 // Default percentage
      }]
    };

    await order.save();

    // Update affiliate earnings
    affiliate.affiliate.commissionEarned += totalCommission;
    affiliate.affiliate.referrals.push({
      user: order.user,
      date: new Date(),
      commission: totalCommission
    });

    await affiliate.save();

    res.json({
      message: 'Commission calculated and applied successfully',
      orderId: order._id,
      totalCommission,
      affiliate: {
        id: affiliate._id,
        name: affiliate.firstName + ' ' + affiliate.lastName,
        code: affiliate.affiliate.code
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/commission/products
// @desc    Get products with commission rates
// @access  Private (Affiliate only)
router.get('/products', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'affiliate') {
      return res.status(403).json({ message: 'Access denied. Affiliate role required.' });
    }

    const products = await Product.find({
      status: 'active',
      'commission.percentage': { $gt: 0 }
    })
    .select('name category brand price commission images')
    .limit(50);

    const commissionProducts = products.map(product => ({
      id: product._id,
      name: product.name,
      category: product.category,
      brand: product.brand,
      price: product.price,
      commission: {
        percentage: product.commission.percentage,
        type: product.commission.type,
        estimatedEarning: product.commission.type === 'percentage' 
          ? (product.price * product.commission.percentage) / 100 
          : product.commission.percentage
      },
      image: product.images[0]?.url || ''
    }));

    res.json({
      products: commissionProducts,
      totalProducts: commissionProducts.length
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router; 