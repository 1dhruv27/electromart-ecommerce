const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const authenticateUser = require('../middleware/authMiddleware'); // Import middleware

// Notice how authenticateUser is injected in the middle
router.post('/add', authenticateUser, cartController.addToCart);

// You would protect other cart routes similarly:
// router.get('/', authenticateUser, cartController.getCartItems);
// router.delete('/remove/:id', authenticateUser, cartController.removeFromCart);

module.exports = router;