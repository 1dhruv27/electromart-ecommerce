const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const authenticateUser = require('../middleware/authMiddleware');

// POST /api/reviews/add - Protected route so only logged-in users can review
router.post('/add', authenticateUser, reviewController.addReview);

module.exports = router;