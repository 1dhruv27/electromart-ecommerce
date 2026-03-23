const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

// This matches the URL your frontend is trying to POST to!
router.post('/create', paymentController.createOrder);
router.post('/verify', paymentController.verifyPayment);

module.exports = router;