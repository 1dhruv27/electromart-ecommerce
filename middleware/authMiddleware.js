const jwt = require('jsonwebtoken');
require('dotenv').config();

const authenticateUser = (req, res, next) => {
    // 1. Get the token from the request header
    // The standard format is "Authorization: Bearer <token>"
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            success: false, 
            message: 'Access denied. No token provided.' 
        });
    }

    // Extract the actual token string
    const token = authHeader.split(' ')[1];

    try {
        // 2. Verify the token using your secret key
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // 3. Attach the decoded payload (usually the user ID) to the request object
        // This allows your controllers to know EXACTLY who is making the request
        req.user = decoded; 

        // 4. Move on to the next middleware or the actual route controller
        next();
    } catch (error) {
        return res.status(403).json({ 
            success: false, 
            message: 'Invalid or expired token.' 
        });
    }
};

module.exports = authenticateUser;