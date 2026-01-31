const express = require('express');
const {
    requestPayment,
    approvePayment,
    getPendingApprovals
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { paymentLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// SECONDARY user routes
router.post('/request', protect, authorize('SECONDARY'), paymentLimiter, requestPayment);

// PRIMARY user routes
router.post('/approve', protect, authorize('PRIMARY'), approvePayment);
router.get('/pending', protect, authorize('PRIMARY'), getPendingApprovals);

module.exports = router;
