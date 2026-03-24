const express = require('express');
const router = express.Router();
const Restaurant = require('../models/Restaurant');
const Category = require('../models/Category');
const MenuItem = require('../models/MenuItem');
const Table = require('../models/Table');

// GET /api/public/menu/:slug — Get full menu for a restaurant
router.get('/menu/:slug', async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ slug: req.params.slug, isDeleted: false });
    
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found.', status: 'not_found' });
    }

    if (!restaurant.isActive) {
      return res.status(403).json({ 
        message: 'This restaurant is currently unavailable.',
        status: 'inactive',
        restaurantName: restaurant.name
      });
    }

    const categories = await Category.find({ 
      restaurantId: restaurant._id, 
      isVisible: true 
    }).sort({ displayOrder: 1 });

    const menuItems = await MenuItem.find({ 
      restaurantId: restaurant._id,
      categoryId: { $in: categories.map(c => c._id) }
    }).sort({ displayOrder: 1 });

    // Group items by category
    const menuByCategory = categories.map(cat => ({
      _id: cat._id,
      name: cat.name,
      items: menuItems.filter(item => item.categoryId.toString() === cat._id.toString())
    }));

    // Check operating hours
    const isOpen = restaurant.isCurrentlyOpen();
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = days[new Date().getDay()];
    const todayHours = restaurant.operatingHours[today];

    res.json({
      restaurant: {
        _id: restaurant._id,
        name: restaurant.name,
        slug: restaurant.slug,
        logo: restaurant.logo,
        coverImage: restaurant.coverImage,
        description: restaurant.description,
        cuisineTags: restaurant.cuisineTags,
        currency: restaurant.currency,
        taxPercent: restaurant.taxPercent,
        estimatedPrepTime: restaurant.estimatedPrepTime,
        customMessage: restaurant.customMessage,
        brandColor: restaurant.brandColor,
        isOpen,
        operatingHours: restaurant.operatingHours,
        todayHours
      },
      menu: menuByCategory
    });
  } catch (error) {
    console.error('Public menu error:', error);
    res.status(500).json({ message: 'Failed to load menu.' });
  }
});

// GET /api/public/table/:slug/:tableNumber — Validate table
router.get('/table/:slug/:tableNumber', async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ slug: req.params.slug, isDeleted: false });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found.', status: 'not_found' });
    }
    if (!restaurant.isActive) {
      return res.status(403).json({ message: 'Restaurant is unavailable.', status: 'inactive' });
    }

    const table = await Table.findOne({ 
      restaurantId: restaurant._id, 
      tableNumber: parseInt(req.params.tableNumber) 
    });
    
    if (!table) {
      return res.status(404).json({ message: 'Table not found.', status: 'not_found' });
    }
    if (!table.isActive) {
      return res.status(403).json({ message: 'This table is currently unavailable.', status: 'table_inactive' });
    }

    res.json({ 
      valid: true, 
      table: { _id: table._id, tableName: table.tableName, tableNumber: table.tableNumber }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to validate table.' });
  }
});

module.exports = router;
