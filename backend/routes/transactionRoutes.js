const express = require('express');
const {
    getTransactionHistory,
    getUserTransactions
} = require('../controllers/transactionController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/history', protect, getTransactionHistory);
router.get('/user/:userId', protect, authorize('PRIMARY'), getUserTransactions);

module.exports = router;
