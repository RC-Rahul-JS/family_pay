/**
 * Notification Service
 * For local testing: logs notifications
 * Can be extended with Firebase Cloud Messaging for production
 */

class NotificationService {
    constructor() {
        this.notifications = []; // In-memory storage for demo
    }

    /**
     * Send notification to user
     */
    async sendNotification(userId, notification) {
        const notif = {
            id: Date.now(),
            userId,
            title: notification.title,
            message: notification.message,
            type: notification.type || 'INFO',
            data: notification.data || {},
            timestamp: new Date(),
            read: false
        };

        this.notifications.push(notif);

        console.log(`📱 Notification sent to user ${userId}:`, notification.title);

        return notif;
    }

    /**
     * Get notifications for a user
     */
    async getUserNotifications(userId, limit = 20) {
        return this.notifications
            .filter(n => n.userId === userId)
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, limit);
    }

    /**
     * Mark notification as read
     */
    async markAsRead(notificationId) {
        const notif = this.notifications.find(n => n.id === notificationId);
        if (notif) {
            notif.read = true;
        }
        return notif;
    }

    /**
     * Send payment request notification
     */
    async notifyPaymentRequest(primaryUserId, paymentData) {
        return this.sendNotification(primaryUserId, {
            title: 'Payment Approval Required',
            message: `${paymentData.userName} requested ₹${paymentData.amount} payment`,
            type: 'PAYMENT_REQUEST',
            data: paymentData
        });
    }

    /**
     * Send payment approval notification
     */
    async notifyPaymentApproval(secondaryUserId, approved, amount) {
        return this.sendNotification(secondaryUserId, {
            title: approved ? 'Payment Approved' : 'Payment Rejected',
            message: approved
                ? `Your payment of ₹${amount} has been approved`
                : `Your payment request of ₹${amount} was rejected`,
            type: approved ? 'PAYMENT_APPROVED' : 'PAYMENT_REJECTED',
            data: { amount, approved }
        });
    }

    /**
     * Send limit exceeded notification
     */
    async notifyLimitExceeded(userId, limitType, amount) {
        return this.sendNotification(userId, {
            title: 'Spending Limit Exceeded',
            message: `Your ${limitType} limit would be exceeded by this ₹${amount} transaction`,
            type: 'LIMIT_EXCEEDED',
            data: { limitType, amount }
        });
    }
}

module.exports = new NotificationService();
