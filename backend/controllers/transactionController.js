const { Transaction, User, Circle, CircleMember } = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');

// @desc    Get transaction history
// @route   GET /api/transactions/history
// @access  Private
const getTransactionHistory = async (req, res, next) => {
    try {
        const { limit = 50, offset = 0, status } = req.query;

        const where = {};

        if (req.user.role === 'PRIMARY') {
            // Primary user sees all circle transactions
            const circle = await Circle.findOne({
                where: { primaryUserId: req.user.id }
            });

            if (circle) {
                where.circleId = circle.id;
            }
        } else {
            // Secondary user sees only their transactions
            where.fromUserId = req.user.id;
        }

        if (status) {
            where.status = status;
        }

        const transactions = await Transaction.findAndCountAll({
            where,
            include: [
                {
                    model: User,
                    as: 'fromUser',
                    attributes: ['id', 'name', 'upiId']
                },
                {
                    model: User,
                    as: 'approver',
                    attributes: ['id', 'name'],
                    required: false
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({
            success: true,
            data: {
                transactions: transactions.rows,
                total: transactions.count,
                limit: parseInt(limit),
                offset: parseInt(offset)
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get user-specific transactions
// @route   GET /api/transactions/user/:userId
// @access  Private (PRIMARY only)
const getUserTransactions = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const { limit = 20 } = req.query;

        // Verify user is in primary's circle
        const circle = await Circle.findOne({
            where: { primaryUserId: req.user.id }
        });

        if (!circle) {
            return res.status(404).json({
                success: false,
                message: 'Circle not found'
            });
        }

        const transactions = await Transaction.findAll({
            where: {
                fromUserId: userId,
                circleId: circle.id
            },
            include: [
                {
                    model: User,
                    as: 'fromUser',
                    attributes: ['id', 'name', 'upiId']
                }
            ],
            limit: parseInt(limit),
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({
            success: true,
            data: transactions
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getTransactionHistory,
    getUserTransactions
};
