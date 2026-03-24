const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const slugify = require('slugify');
const Restaurant = require('../models/Restaurant');
const Table = require('../models/Table');
const Category = require('../models/Category');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const authMiddleware = require('../middleware/authMiddleware');
const superAdminGuard = require('../middleware/superAdminGuard');

// All routes require super admin auth
router.use(authMiddleware, superAdminGuard);

// GET /api/admin/dashboard — Dashboard stats
router.get('/dashboard', async (req, res) => {
  try {
    const totalRestaurants = await Restaurant.countDocuments({ isDeleted: false });
    const activeRestaurants = await Restaurant.countDocuments({ isActive: true, isDeleted: false });
    const inactiveRestaurants = totalRestaurants - activeRestaurants;

    // Order stats
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayOrders, weekOrders, monthOrders, totalOrders] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: todayStart }, paymentStatus: 'paid' }),
      Order.countDocuments({ createdAt: { $gte: weekStart }, paymentStatus: 'paid' }),
      Order.countDocuments({ createdAt: { $gte: monthStart }, paymentStatus: 'paid' }),
      Order.countDocuments({ paymentStatus: 'paid' })
    ]);

    // Revenue
    const revenueAgg = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].total : 0;

    // Per-restaurant revenue
    const perRestaurantRevenue = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: '$restaurantId', revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $lookup: { from: 'restaurants', localField: '_id', foreignField: '_id', as: 'restaurant' } },
      { $unwind: '$restaurant' },
      { $project: { name: '$restaurant.name', slug: '$restaurant.slug', revenue: 1, orders: 1 } },
      { $sort: { revenue: -1 } },
      { $limit: 20 }
    ]);

    // Recent orders
    const recentOrders = await Order.find({ paymentStatus: 'paid' })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('restaurantId', 'name slug');

    res.json({
      totalRestaurants,
      activeRestaurants,
      inactiveRestaurants,
      orderStats: { today: todayOrders, thisWeek: weekOrders, thisMonth: monthOrders, total: totalOrders },
      totalRevenue,
      perRestaurantRevenue,
      recentOrders
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Failed to load dashboard stats.' });
  }
});

// GET /api/admin/restaurants — List all restaurants
router.get('/restaurants', async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const filter = { isDeleted: false };

    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [restaurants, total] = await Promise.all([
      Restaurant.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Restaurant.countDocuments(filter)
    ]);

    // Get order counts and revenue per restaurant
    const restaurantIds = restaurants.map(r => r._id);
    const orderStats = await Order.aggregate([
      { $match: { restaurantId: { $in: restaurantIds }, paymentStatus: 'paid' } },
      { $group: { _id: '$restaurantId', totalOrders: { $sum: 1 }, totalRevenue: { $sum: '$totalAmount' } } }
    ]);

    const statsMap = {};
    orderStats.forEach(s => { statsMap[s._id.toString()] = s; });

    const enriched = restaurants.map(r => ({
      ...r.toJSON(),
      totalOrders: statsMap[r._id.toString()]?.totalOrders || 0,
      totalRevenue: statsMap[r._id.toString()]?.totalRevenue || 0
    }));

    res.json({ restaurants: enriched, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    console.error('List restaurants error:', error);
    res.status(500).json({ message: 'Failed to list restaurants.' });
  }
});

// POST /api/admin/restaurants — Create new restaurant
router.post('/restaurants', async (req, res) => {
  try {
    const { name, ownerName, email, phone, address, city, pincode, cuisineTags } = req.body;

    if (!name || !ownerName || !email) {
      return res.status(400).json({ message: 'Name, owner name, and email are required.' });
    }

    // Check email uniqueness
    const existing = await Restaurant.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'A restaurant with this email already exists.' });
    }

    // Generate slug: restaurant-name-uuid4short
    const baseSlug = slugify(name, { lower: true, strict: true });
    const shortUuid = uuidv4().split('-')[0];
    const slug = `${baseSlug}-${shortUuid}`;

    // Generate random password
    const password = 'Rest@' + Math.random().toString(36).substring(2, 8) + Math.floor(Math.random() * 100);
    const passwordHash = await bcrypt.hash(password, 12);

    const restaurant = await Restaurant.create({
      slug,
      name,
      ownerName,
      email,
      passwordHash,
      phone: phone || '',
      address: address || '',
      city: city || '',
      pincode: pincode || '',
      cuisineTags: cuisineTags || [],
      platformFeePercent: parseFloat(process.env.PLATFORM_FEE_PERCENT) || 5
    });

    res.status(201).json({
      message: 'Restaurant created successfully',
      restaurant: restaurant.toJSON(),
      credentials: { email, password }, // Show password once
      menuUrl: `/menu/${slug}`
    });
  } catch (error) {
    console.error('Create restaurant error:', error);
    res.status(500).json({ message: 'Failed to create restaurant.' });
  }
});

// GET /api/admin/restaurants/:id — Get single restaurant
router.get('/restaurants/:id', async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant || restaurant.isDeleted) {
      return res.status(404).json({ message: 'Restaurant not found.' });
    }
    res.json(restaurant.toJSON());
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch restaurant.' });
  }
});

// PUT /api/admin/restaurants/:id — Edit restaurant
router.put('/restaurants/:id', async (req, res) => {
  try {
    const updates = req.body;
    delete updates.passwordHash; // Never allow password update through this route
    delete updates.slug; // Slug is immutable

    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!restaurant || restaurant.isDeleted) {
      return res.status(404).json({ message: 'Restaurant not found.' });
    }

    res.json({ message: 'Restaurant updated', restaurant: restaurant.toJSON() });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update restaurant.' });
  }
});

// PATCH /api/admin/restaurants/:id/toggle — Activate/Deactivate
router.patch('/restaurants/:id/toggle', async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant || restaurant.isDeleted) {
      return res.status(404).json({ message: 'Restaurant not found.' });
    }

    restaurant.isActive = !restaurant.isActive;
    await restaurant.save();

    res.json({ message: `Restaurant ${restaurant.isActive ? 'activated' : 'deactivated'}`, isActive: restaurant.isActive });
  } catch (error) {
    res.status(500).json({ message: 'Failed to toggle restaurant status.' });
  }
});

// DELETE /api/admin/restaurants/:id — Soft delete
router.delete('/restaurants/:id', async (req, res) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, isActive: false },
      { new: true }
    );

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found.' });
    }

    res.json({ message: 'Restaurant deleted (soft delete)' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete restaurant.' });
  }
});

// PATCH /api/admin/restaurants/:id/reset-password — Reset restaurant password
router.patch('/restaurants/:id/reset-password', async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant || restaurant.isDeleted) {
      return res.status(404).json({ message: 'Restaurant not found.' });
    }

    const newPassword = 'Rest@' + Math.random().toString(36).substring(2, 8) + Math.floor(Math.random() * 100);
    restaurant.passwordHash = await bcrypt.hash(newPassword, 12);
    await restaurant.save();

    res.json({ message: 'Password reset successful', newPassword });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reset password.' });
  }
});

// GET /api/admin/orders — All platform orders (read-only)
router.get('/orders', async (req, res) => {
  try {
    const { restaurant, status, paymentStatus, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (restaurant) filter.restaurantId = restaurant;
    if (status) filter.orderStatus = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).populate('restaurantId', 'name slug'),
      Order.countDocuments(filter)
    ]);

    res.json({ orders, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch orders.' });
  }
});

// GET /api/admin/settings — Platform settings
router.get('/settings', async (req, res) => {
  res.json({
    platformFeePercent: parseFloat(process.env.PLATFORM_FEE_PERCENT) || 5,
    platformName: process.env.PLATFORM_NAME || 'QR Dine'
  });
});

module.exports = router;
