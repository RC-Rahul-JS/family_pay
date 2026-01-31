const express = require('express');
const {
    createCircle,
    addMember,
    removeMember,
    setLimit,
    getMembers,
    getMyCircle
} = require('../controllers/circleController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// PRIMARY user routes
router.post('/create', protect, authorize('PRIMARY'), createCircle);
router.post('/add-member', protect, authorize('PRIMARY'), addMember);
router.delete('/remove-member/:memberId', protect, authorize('PRIMARY'), removeMember);
router.put('/set-limit/:memberId', protect, authorize('PRIMARY'), setLimit);
router.get('/members', protect, authorize('PRIMARY'), getMembers);

// SECONDARY user routes
router.get('/my-circle', protect, authorize('SECONDARY'), getMyCircle);

module.exports = router;
