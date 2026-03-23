const db = require('../models/db');

exports.addToCart = async (req, res) => {
    try {
        const { product_id, quantity } = req.body;
        
        // IMPORTANT: We now get the user ID from the verified JWT, not the request body!
        const user_id = req.user.id; 
        
        const qty = quantity || 1;

        const query = `
            INSERT INTO cart_items (user_id, product_id, quantity) 
            VALUES (?, ?, ?) 
            ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)
        `;
        
        await db.query(query, [user_id, product_id, qty]);
        res.status(200).json({ success: true, message: 'Cart updated successfully' });
        
    } catch (error) {
        res.status(500).json({ success: false, message: 'Database error', error: error.message });
    }
};