const express = require('express');
const notificationService = require('../services/notificationService');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Get user notifications
router.get('/', protect, async (req, res, next) => {
    try {
        const notifications = await notificationService.getUserNotifications(req.user.id);
        res.status(200).json({
            success: true,
            data: notifications
        });
    } catch (error) {
        next(error);
    }
});

// Mark notification as read
router.put('/:notificationId/read', protect, async (req, res, next) => {
    try {
        const notification = await notificationService.markAsRead(parseInt(req.params.notificationId));
        res.status(200).json({
            success: true,
            data: notification
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
