const crypto = require('crypto');
const Razorpay = require('razorpay');
require('dotenv').config();

// Initialize Razorpay with the keys from your .env file
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

exports.createOrder = async (req, res) => {
    try {
        const { amount } = req.body; // Amount comes from checkout.js

        // Razorpay expects the amount in the smallest currency unit (paise for INR)
        // So ₹399 becomes 39900 paise
        const options = {
            amount: Math.round(amount * 100), 
            currency: "INR",
            receipt: "receipt_order_" + Math.floor(Math.random() * 1000)
        };
        
        // Ask Razorpay to create an order
        const order = await razorpay.orders.create(options);
        
        // Send the order details back to the frontend
        res.status(200).json({
            success: true,
            orderId: order.id,
            amount: order.amount,
            currency: order.currency
        });
    } catch (error) {
        console.error("Razorpay Error:", error);
        res.status(500).json({ success: false, message: 'Payment initiation failed', error: error.message });
    }
};
exports.verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        // Create our own signature using the secret key to see if it matches Razorpay's
        const sign = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSign = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(sign.toString())
            .digest("hex");

        if (razorpay_signature === expectedSign) {
            // The payment is 100% legit! 
            // (If you have an order status in your DB, you would update it to 'Paid' here)
            return res.status(200).json({ success: true, message: "Payment verified successfully!" });
        } else {
            return res.status(400).json({ success: false, message: "Invalid signature!" });
        }
    } catch (error) {
        console.error("Verification Error:", error);
        res.status(500).json({ success: false, message: "Server error during verification" });
    }
};