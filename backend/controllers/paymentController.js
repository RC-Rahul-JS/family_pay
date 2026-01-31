const { Transaction, CircleMember, User, Circle } = require('../models');
const { Op } = require('sequelize');
const npciGateway = require('../services/npciGateway');
const notificationService = require('../services/notificationService');

/**
 * Reset spending limits if needed
 */
const resetLimitsIfNeeded = async (member) => {
    const today = new Date().toISOString().split('T')[0];
    const lastReset = member.lastResetDate;

    // Reset daily if it's a new day
    if (lastReset !== today) {
        member.currentDailySpent = 0;
        member.lastResetDate = today;
    }

    // Reset monthly if it's a new month
    const currentMonth = new Date().getMonth();
    const lastResetMonth = new Date(lastReset).getMonth();

    if (currentMonth !== lastResetMonth) {
        member.currentMonthlySpent = 0;
    }

    await member.save();
};

// @desc    Request a payment
// @route   POST /api/payment/request
// @access  Private (SECONDARY users)
const requestPayment = async (req, res, next) => {
    try {
        const { toUpiId, amount, description } = req.body;

        // Validation
        if (!toUpiId || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide recipient UPI ID and amount'
            });
        }

        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be greater than 0'
            });
        }

        // Get user's circle membership
        const membership = await CircleMember.findOne({
            where: { secondaryUserId: req.user.id },
            include: [
                {
                    model: Circle,
                    as: 'circle'
                }
            ]
        });

        if (!membership) {
            return res.status(403).json({
                success: false,
                message: 'You are not part of any circle. Please contact your family admin.'
            });
        }

        // Reset limits if needed
        await resetLimitsIfNeeded(membership);

        // Check limits
        const newDailySpent = parseFloat(membership.currentDailySpent) + parseFloat(amount);
        const newMonthlySpent = parseFloat(membership.currentMonthlySpent) + parseFloat(amount);

        if (newDailySpent > parseFloat(membership.dailyLimit)) {
            await notificationService.notifyLimitExceeded(req.user.id, 'daily', amount);
            return res.status(400).json({
                success: false,
                message: `Daily limit exceeded. Available: ₹${parseFloat(membership.dailyLimit) - parseFloat(membership.currentDailySpent)}`
            });
        }

        if (newMonthlySpent > parseFloat(membership.monthlyLimit)) {
            await notificationService.notifyLimitExceeded(req.user.id, 'monthly', amount);
            return res.status(400).json({
                success: false,
                message: `Monthly limit exceeded. Available: ₹${parseFloat(membership.monthlyLimit) - parseFloat(membership.currentMonthlySpent)}`
            });
        }

        // Determine status (PENDING for minors, auto-process for adults)
        let status = 'PENDING';
        let transactionRef = null;

        if (!req.user.isMinor) {
            // Auto-process for adult users
            const paymentResult = await npciGateway.processPayment({
                fromUpiId: req.user.upiId,
                toUpiId,
                amount
            });

            if (paymentResult.success) {
                status = 'COMPLETED';
                transactionRef = paymentResult.transactionRef;

                // Update spending
                membership.currentDailySpent = newDailySpent;
                membership.currentMonthlySpent = newMonthlySpent;
                await membership.save();
            } else {
                status = 'FAILED';
            }
        }

        // Create transaction record
        const transaction = await Transaction.create({
            fromUserId: req.user.id,
            toUpiId,
            amount,
            status,
            description: description || '',
            transactionRef,
            circleId: membership.circleId
        });

        // Send notification to primary user if minor
        if (req.user.isMinor) {
            await notificationService.notifyPaymentRequest(membership.circle.primaryUserId, {
                userName: req.user.name,
                amount,
                transactionId: transaction.id,
                description
            });
        }

        res.status(201).json({
            success: true,
            message: req.user.isMinor
                ? 'Payment request sent for approval'
                : status === 'COMPLETED'
                    ? 'Payment processed successfully'
                    : 'Payment failed',
            data: transaction
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Approve or reject a payment
// @route   POST /api/payment/approve
// @access  Private (PRIMARY users)
const approvePayment = async (req, res, next) => {
    try {
        const { transactionId, approved } = req.body;

        // Validation
        if (!transactionId || approved === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Please provide transaction ID and approval status'
            });
        }

        // Get transaction
        const transaction = await Transaction.findByPk(transactionId, {
            include: [
                {
                    model: User,
                    as: 'fromUser',
                    attributes: ['id', 'name', 'upiId', 'isMinor']
                },
                {
                    model: Circle,
                    as: 'circle'
                }
            ]
        });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found'
            });
        }

        // Verify primary user owns this circle
        if (transaction.circle.primaryUserId !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to approve this transaction'
            });
        }

        // Check if already processed
        if (transaction.status !== 'PENDING') {
            return res.status(400).json({
                success: false,
                message: `Transaction is already ${transaction.status.toLowerCase()}`
            });
        }

        if (approved) {
            // Process payment through NPCI
            const paymentResult = await npciGateway.processPayment({
                fromUpiId: transaction.fromUser.upiId,
                toUpiId: transaction.toUpiId,
                amount: transaction.amount
            });

            if (paymentResult.success) {
                transaction.status = 'COMPLETED';
                transaction.transactionRef = paymentResult.transactionRef;
                transaction.approvedBy = req.user.id;
                transaction.approvedAt = new Date();

                // Update spending
                const membership = await CircleMember.findOne({
                    where: {
                        circleId: transaction.circleId,
                        secondaryUserId: transaction.fromUserId
                    }
                });

                if (membership) {
                    await resetLimitsIfNeeded(membership);
                    membership.currentDailySpent = parseFloat(membership.currentDailySpent) + parseFloat(transaction.amount);
                    membership.currentMonthlySpent = parseFloat(membership.currentMonthlySpent) + parseFloat(transaction.amount);
                    await membership.save();
                }

                // Notify secondary user
                await notificationService.notifyPaymentApproval(
                    transaction.fromUserId,
                    true,
                    transaction.amount
                );
            } else {
                transaction.status = 'FAILED';
                await notificationService.notifyPaymentApproval(
                    transaction.fromUserId,
                    false,
                    transaction.amount
                );
            }
        } else {
            // Rejected
            transaction.status = 'REJECTED';
            transaction.approvedBy = req.user.id;
            transaction.approvedAt = new Date();

            await notificationService.notifyPaymentApproval(
                transaction.fromUserId,
                false,
                transaction.amount
            );
        }

        await transaction.save();

        res.status(200).json({
            success: true,
            message: approved
                ? transaction.status === 'COMPLETED' ? 'Payment approved and processed' : 'Payment processing failed'
                : 'Payment rejected',
            data: transaction
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get pending approvals
// @route   GET /api/payment/pending
// @access  Private (PRIMARY users)
const getPendingApprovals = async (req, res, next) => {
    try {
        // Get primary user's circle
        const circle = await Circle.findOne({
            where: { primaryUserId: req.user.id }
        });

        if (!circle) {
            return res.status(404).json({
                success: false,
                message: 'No circle found'
            });
        }

        // Get pending transactions
        const pendingTransactions = await Transaction.findAll({
            where: {
                circleId: circle.id,
                status: 'PENDING'
            },
            include: [
                {
                    model: User,
                    as: 'fromUser',
                    attributes: ['id', 'name', 'upiId', 'isMinor']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({
            success: true,
            data: pendingTransactions
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    requestPayment,
    approvePayment,
    getPendingApprovals
};
