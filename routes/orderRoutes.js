const express = require('express');
const router = express.Router();
const db = require('../models/db');
const authenticateUser = require('../middleware/authMiddleware');
const orderController = require('../controllers/orderController');

// GET: Fetch all orders for the logged-in user
router.get('/', authenticateUser, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Fetch the user's orders, sorted by newest first
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', 
            [userId]
        );
        
        res.status(200).json({ success: true, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch orders', error: error.message });
    }
});

// POST: Save the new order to the database after checkout
router.post('/create', authenticateUser, orderController.createOrder);
// Route to cancel an order
router.put('/cancel/:id', authenticateUser, orderController.cancelOrder);

// Add this near your other routes
router.get('/admin/all', orderController.getAllOrdersAdmin);
// PUT request because we are updating existing data
router.put('/admin/:id/status', orderController.updateOrderStatus);

module.exports = router;