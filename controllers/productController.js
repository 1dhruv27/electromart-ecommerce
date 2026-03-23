const db = require('../models/db');

// GET all products (with Search, Filter, and Sorting)
exports.getAllProducts = async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice, sort } = req.query;
        
        // Start with a base query that selects everything
        let query = 'SELECT * FROM products WHERE 1=1';
        const queryParams = [];

        // 1. Search by Name
        if (search) {
            query += ' AND name LIKE ?';
            queryParams.push(`%${search}%`);
        }

        // 2. Filter by Category (UPDATED: Now supports multiple comma-separated categories from checkboxes)
        if (category && category !== 'all' && category !== 'All') {
            const categoryArray = category.split(','); // Converts "Fans,Televisions" into an array
            const placeholders = categoryArray.map(() => '?').join(','); // Creates "?,?" for SQL safely
            query += ` AND category IN (${placeholders})`;
            queryParams.push(...categoryArray); // Push all selected categories into the query params
        }

        // 3. Filter by Price Range
        if (minPrice) {
            query += ' AND price >= ?';
            queryParams.push(Number(minPrice));
        }
        if (maxPrice) {
            query += ' AND price <= ?';
            queryParams.push(Number(maxPrice));
        }

        // 4. Sorting
        if (sort === 'low') {
            query += ' ORDER BY price ASC';
        } else if (sort === 'high') {
            query += ' ORDER BY price DESC';
        } else {
            query += ' ORDER BY created_at DESC'; // Default sorting
        }

        const [products] = await db.query(query, queryParams);
        res.status(200).json({ success: true, products });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const productId = req.params.id;

        // 1. Fetch the product details
        const [products] = await db.query('SELECT * FROM products WHERE id = ?', [productId]);
        
        if (products.length === 0) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        
        const product = products[0];

        // 2. Fetch the reviews for this product (Join with users to get reviewer names)
        const [reviews] = await db.query(`
            SELECT r.id, r.rating, r.comment, r.created_at, u.name as reviewer_name 
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.product_id = ?
            ORDER BY r.created_at DESC
        `, [productId]);

        res.status(200).json({ 
            success: true, 
            product, 
            reviews 
        });

    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
// Add a brand new product from the Admin panel
exports.addProduct = async (req, res) => {
    try {
        const { name, category, description, price, stock, image_url, average_rating, review_count } = req.body;
        
        // Insert directly into MySQL!
        const [result] = await db.query(
            `INSERT INTO products (name, category, description, price, stock, image_url, average_rating, review_count) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [name, category, description, price, stock, image_url, average_rating, review_count]
        );
        
        res.status(201).json({ success: true, message: 'Product added!', productId: result.insertId });
    } catch (error) {
        console.error("Add Product Error:", error);
        res.status(500).json({ success: false, message: 'Failed to add product to database', error: error.message });
    }
};