const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');

const router = express.Router();

// Admin middleware - check if user is admin
const adminAuth = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    next();
  } catch (err) {
    res.status(500).send('Server error');
  }
};

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard analytics
// @access  Private (Admin only)
router.get('/dashboard', [auth, adminAuth], async (req, res) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    // User analytics
    const totalUsers = await User.countDocuments();
    const newUsersThisMonth = await User.countDocuments({
      createdAt: { $gte: startOfMonth }
    });
    const newUsersThisYear = await User.countDocuments({
      createdAt: { $gte: startOfYear }
    });
    const verifiedUsers = await User.countDocuments({ emailVerified: true });
    const affiliateUsers = await User.countDocuments({ role: 'affiliate' });

    // Order analytics
    const totalOrders = await Order.countDocuments();
    const ordersThisMonth = await Order.countDocuments({
      createdAt: { $gte: startOfMonth }
    });
    const ordersThisYear = await Order.countDocuments({
      createdAt: { $gte: startOfYear }
    });

    // Revenue analytics
    const totalRevenue = await Order.aggregate([
      { $match: { status: { $in: ['completed', 'shipped'] } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    const monthlyRevenue = await Order.aggregate([
      { 
        $match: { 
          status: { $in: ['completed', 'shipped'] },
          createdAt: { $gte: startOfMonth }
        } 
      },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    const yearlyRevenue = await Order.aggregate([
      { 
        $match: { 
          status: { $in: ['completed', 'shipped'] },
          createdAt: { $gte: startOfYear }
        } 
      },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    // Commission analytics
    const totalCommissions = await Order.aggregate([
      { $match: { status: { $in: ['completed', 'shipped'] } } },
      { $group: { _id: null, total: { $sum: '$commission.total' } } }
    ]);

    const monthlyCommissions = await Order.aggregate([
      { 
        $match: { 
          status: { $in: ['completed', 'shipped'] },
          createdAt: { $gte: startOfMonth }
        } 
      },
      { $group: { _id: null, total: { $sum: '$commission.total' } } }
    ]);

    // Product analytics
    const totalProducts = await Product.countDocuments();
    const activeProducts = await Product.countDocuments({ isActive: true });
    const arCompatibleProducts = await Product.countDocuments({ 'images.isAR': true });

    // Recent activity
    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('user', 'firstName lastName email')
      .select('orderNumber total status createdAt user');

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('firstName lastName email role emailVerified createdAt');

    // Top performing products
    const topProducts = await Order.aggregate([
      { $unwind: '$items' },
      { $group: { 
        _id: '$items.product', 
        totalSold: { $sum: '$items.quantity' },
        totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
      }},
      { $sort: { totalSold: -1 } },
      { $limit: 10 },
      { $lookup: { 
        from: 'products', 
        localField: '_id', 
        foreignField: '_id', 
        as: 'product' 
      }},
      { $unwind: '$product' },
      { $project: {
        name: '$product.name',
        totalSold: 1,
        totalRevenue: 1,
        price: '$product.price'
      }}
    ]);

    // Top affiliates
    const topAffiliates = await User.aggregate([
      { $match: { role: 'affiliate' } },
      { $lookup: {
        from: 'orders',
        localField: '_id',
        foreignField: 'affiliate.user',
        as: 'orders'
      }},
      { $project: {
        firstName: 1,
        lastName: 1,
        email: 1,
        totalCommissions: { $sum: '$orders.commission.total' },
        totalOrders: { $size: '$orders' }
      }},
      { $sort: { totalCommissions: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      analytics: {
        users: {
          total: totalUsers,
          newThisMonth: newUsersThisMonth,
          newThisYear: newUsersThisYear,
          verified: verifiedUsers,
          affiliate: affiliateUsers
        },
        orders: {
          total: totalOrders,
          thisMonth: ordersThisMonth,
          thisYear: ordersThisYear
        },
        revenue: {
          total: totalRevenue[0]?.total || 0,
          thisMonth: monthlyRevenue[0]?.total || 0,
          thisYear: yearlyRevenue[0]?.total || 0
        },
        commissions: {
          total: totalCommissions[0]?.total || 0,
          thisMonth: monthlyCommissions[0]?.total || 0
        },
        products: {
          total: totalProducts,
          active: activeProducts,
          arCompatible: arCompatibleProducts
        }
      },
      recentActivity: {
        orders: recentOrders,
        users: recentUsers
      },
      topPerformers: {
        products: topProducts,
        affiliates: topAffiliates
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/admin/users
// @desc    Get all users with pagination and filtering
// @access  Private (Admin only)
router.get('/users', [auth, adminAuth], async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search, verified } = req.query;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (role) filter.role = role;
    if (verified !== undefined) filter.emailVerified = verified === 'true';
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(filter)
      .select('-password -emailVerificationToken -passwordResetToken -twoFactorAuth')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(filter);

    res.json({
      users,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        hasNext: skip + users.length < total,
        hasPrev: page > 1
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/admin/users/:id/role
// @desc    Update user role
// @access  Private (Admin only)
router.put('/users/:id/role', [auth, adminAuth], async (req, res) => {
  try {
    const { role } = req.body;
    const { id } = req.params;

    if (!['customer', 'admin', 'affiliate'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User role updated successfully', user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/admin/users/:id/status
// @desc    Update user status (active/inactive)
// @access  Private (Admin only)
router.put('/users/:id/status', [auth, adminAuth], async (req, res) => {
  try {
    const { isActive } = req.body;
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { isActive },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User status updated successfully', user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/admin/sales
// @desc    Get sales analytics with date filtering
// @access  Private (Admin only)
router.get('/sales', [auth, adminAuth], async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'day' } = req.query;
    
    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      };
    }

    // Sales by date
    const salesByDate = await Order.aggregate([
      { $match: { 
        ...dateFilter,
        status: { $in: ['completed', 'shipped'] }
      }},
      {
        $group: {
          _id: {
            $dateToString: {
              format: groupBy === 'month' ? '%Y-%m' : '%Y-%m-%d',
              date: '$createdAt'
            }
          },
          totalSales: { $sum: '$total' },
          orderCount: { $sum: 1 },
          totalCommissions: { $sum: '$commission.total' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Sales by category
    const salesByCategory = await Order.aggregate([
      { $match: { 
        ...dateFilter,
        status: { $in: ['completed', 'shipped'] }
      }},
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' },
      {
        $group: {
          _id: '$product.category',
          totalSales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          totalQuantity: { $sum: '$items.quantity' }
        }
      },
      { $sort: { totalSales: -1 } }
    ]);

    // Top customers
    const topCustomers = await Order.aggregate([
      { $match: { 
        ...dateFilter,
        status: { $in: ['completed', 'shipped'] }
      }},
      {
        $group: {
          _id: '$user',
          totalSpent: { $sum: '$total' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          firstName: '$user.firstName',
          lastName: '$user.lastName',
          email: '$user.email',
          totalSpent: 1,
          orderCount: 1
        }
      }
    ]);

    res.json({
      salesByDate,
      salesByCategory,
      topCustomers
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/admin/affiliates
// @desc    Get affiliate performance analytics
// @access  Private (Admin only)
router.get('/affiliates', [auth, adminAuth], async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      };
    }

    const affiliateStats = await User.aggregate([
      { $match: { role: 'affiliate' } },
      {
        $lookup: {
          from: 'orders',
          localField: '_id',
          foreignField: 'affiliate.user',
          as: 'orders'
        }
      },
      {
        $project: {
          firstName: 1,
          lastName: 1,
          email: 1,
          affiliateCode: '$affiliate.code',
          totalCommissions: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$orders',
                    cond: { $in: ['$$this.status', ['completed', 'shipped']] }
                  }
                },
                as: 'order',
                in: '$$order.commission.total'
              }
            }
          },
          totalOrders: {
            $size: {
              $filter: {
                input: '$orders',
                cond: { $in: ['$$this.status', ['completed', 'shipped']] }
              }
            }
          },
          totalRevenue: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$orders',
                    cond: { $in: ['$$this.status', ['completed', 'shipped']] }
                  }
                },
                as: 'order',
                in: '$$order.total'
              }
            }
          }
        }
      },
      { $sort: { totalCommissions: -1 } }
    ]);

    res.json({ affiliateStats });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router; 