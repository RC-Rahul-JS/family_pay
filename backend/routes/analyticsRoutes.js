const express = require('express');
const {
    getSummary,
    getMonthlyBreakdown
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/summary', protect, authorize('PRIMARY'), getSummary);
router.get('/monthly', protect, authorize('PRIMARY'), getMonthlyBreakdown);

module.exports = router;
