const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// 1. Import Routes (All imports go at the top)
const authRoutes = require('./routes/authRoutes');
const cartRoutes = require('./routes/cartRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
// NEW: Import the admin routes
const adminRoutes = require('./routes/adminRoutes'); 
const orderRoutes = require('./routes/orderRoutes');
const productRoutes = require('./routes/productRoutes');


// 2. Initialize App
const app = express();

// 3. Global Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 4. Mount API Routes (Tell Express to use the routes)
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes); 
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/payment', require('./routes/paymentRoutes'));

// 5. Frontend Route (Fallback for the main page)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 6. Start the Server (This should ALWAYS be at the very bottom)
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server is officially live at http://localhost:${PORT}`);
});