const db = require('../models/db');
const authMiddleware = require('../middleware/authMiddleware');

// 1. Create a new order after checkout
// 1. Create a new order after checkout
exports.createOrder = async (req, res) => {
    try {
        // Notice we changed 'address_id' to 'address'
        const { address, total_price, payment_method, cartItems } = req.body;
        const user_id = req.user.id; 

        // STEP A: Insert the new address into the database first!
        const [addressResult] = await db.query(
            `INSERT INTO addresses (user_id, full_name, phone, address_line, city, state, pincode) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [user_id, address.full_name, address.phone, address.address_line, address.city, address.state, address.pincode]
        );
        
        // Grab the ID of the address we literally just created
        const new_address_id = addressResult.insertId;

        // STEP B: Insert the main order using our shiny new address ID
        const [orderResult] = await db.query(
            `INSERT INTO orders (user_id, address_id, total_price, payment_method, order_status) 
             VALUES (?, ?, ?, ?, 'Pending')`,
            [user_id, new_address_id, total_price, payment_method]
        );
        
        const order_id = orderResult.insertId;

        // STEP C: Loop through the cart and insert each item into `order_items`
        if (cartItems && cartItems.length > 0) {
            for (let item of cartItems) {
                await db.query(
                    `INSERT INTO order_items (order_id, product_id, quantity, price) 
                     VALUES (?, ?, ?, ?)`,
                    [order_id, item.id, item.quantity, item.price]
                );
            }
        }

        res.status(201).json({ success: true, message: 'Order created successfully!', orderId: order_id });
    } catch (error) {
        console.error("Create Order Error:", error);
        res.status(500).json({ success: false, message: 'Failed to save order to database', error: error.message });
    }
};
// Cancel an order
exports.cancelOrder = async (req, res) => {
    try {
        const orderId = req.params.id;
        const userId = req.user.id; // From your auth token

        // Update the order status to 'Cancelled' only if it belongs to the logged-in user
        const [result] = await db.query(
            `UPDATE orders SET order_status = 'Cancelled' WHERE id = ? AND user_id = ?`,
            [orderId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        res.status(200).json({ success: true, message: "Order cancelled successfully." });
    } catch (error) {
        console.error("Cancel Order Error:", error);
        res.status(500).json({ success: false, message: "Failed to cancel order" });
    }
};

// ADMIN: Get all orders from the database
exports.getAllOrdersAdmin = async (req, res) => {
    try {
        // Fetch all orders, newest first
        // Fetch all orders, newest first (Using your exact column names!)
        const [orders] = await db.query(
            `SELECT id, total_price, order_status, created_at, payment_method 
             FROM orders 
             ORDER BY created_at DESC`
        );
        
        res.json({ success: true, orders: orders });
    } catch (error) {
        console.error("Admin Fetch Orders Error:", error);
        res.status(500).json({ success: false, message: 'Failed to fetch admin orders' });
    }
};

// ADMIN: Update order status
exports.updateOrderStatus = async (req, res) => {
    try {
        const orderId = req.params.id;
        const { status } = req.body; // We will send 'Shipped' from the frontend
        
        await db.query(
            'UPDATE orders SET order_status = ? WHERE id = ?',
            [status, orderId]
        );
        
        res.json({ success: true, message: `Order ${orderId} marked as ${status}!` });
    } catch (error) {
        console.error("Update Status Error:", error);
        res.status(500).json({ success: false, message: 'Failed to update order status' });
    }
};