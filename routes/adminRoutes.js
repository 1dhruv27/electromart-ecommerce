const express = require('express');
const router = express.Router();
const db = require('../models/db');
const authenticateUser = require('../middleware/authMiddleware');

// GET all orders (Admin only)
router.get('/orders', authenticateUser, async (req, res) => {
    try {
        // Check if user is an admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Admin access required.' });
        }

        const query = `
            SELECT o.id, u.name as customer_name, o.total_price, o.payment_method, o.order_status, o.created_at 
            FROM orders o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
        `;
        const [orders] = await db.query(query);
        res.status(200).json({ success: true, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// UPDATE order status
router.put('/orders/:id/status', authenticateUser, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin access required.' });
        
        const { status } = req.body;
        const orderId = req.params.id;

        await db.query('UPDATE orders SET order_status = ? WHERE id = ?', [status, orderId]);
        res.status(200).json({ success: true, message: 'Order status updated' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;