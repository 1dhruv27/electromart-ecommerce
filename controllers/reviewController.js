const db = require('../models/db');

exports.addReview = async (req, res) => {
    // Note: In production, wrap this in a MySQL Transaction (BEGIN...COMMIT)
    try {
        const { user_id, product_id, rating, comment } = req.body;

        // 1. Insert the review (Will fail if user already reviewed due to UNIQUE constraint)
        await db.query(
            `INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)`,
            [user_id, product_id, rating, comment]
        );

        // 2. Recalculate and update product table aggregates
        const updateQuery = `
            UPDATE products 
            SET 
                average_rating = (SELECT AVG(rating) FROM reviews WHERE product_id = ?),
                review_count = (SELECT COUNT(*) FROM reviews WHERE product_id = ?)
            WHERE id = ?
        `;
        
        await db.query(updateQuery, [product_id, product_id, product_id]);

        res.status(201).json({ success: true, message: 'Review added successfully' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'You have already reviewed this product.' });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};