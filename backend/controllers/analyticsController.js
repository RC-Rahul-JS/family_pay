const { Transaction, User, Circle, CircleMember } = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');

// @desc    Get spending summary/analytics
// @route   GET /api/analytics/summary
// @access  Private (PRIMARY only)
const getSummary = async (req, res, next) => {
    try {
        // Get primary user's circle
        const circle = await Circle.findOne({
            where: { primaryUserId: req.user.id },
            include: [
                {
                    model: CircleMember,
                    as: 'members',
                    include: [
                        {
                            model: User,
                            as: 'secondaryUser',
                            attributes: ['id', 'name', 'upiId']
                        }
                    ]
                }
            ]
        });

        if (!circle) {
            return res.status(404).json({
                success: false,
                message: 'No circle found'
            });
        }

        // Get total spending statistics
        const totalStats = await Transaction.findOne({
            where: {
                circleId: circle.id,
                status: 'COMPLETED'
            },
            attributes: [
                [sequelize.fn('COUNT', sequelize.col('id')), 'totalTransactions'],
                [sequelize.fn('SUM', sequelize.col('amount')), 'totalSpent']
            ],
            raw: true
        });

        // Get pending count
        const pendingCount = await Transaction.count({
            where: {
                circleId: circle.id,
                status: 'PENDING'
            }
        });

        // Get spending by member
        const memberSpending = await Transaction.findAll({
            where: {
                circleId: circle.id,
                status: 'COMPLETED'
            },
            attributes: [
                'fromUserId',
                [sequelize.fn('COUNT', sequelize.col('Transaction.id')), 'transactionCount'],
                [sequelize.fn('SUM', sequelize.col('amount')), 'totalSpent']
            ],
            include: [
                {
                    model: User,
                    as: 'fromUser',
                    attributes: ['id', 'name', 'upiId']
                }
            ],
            group: ['fromUserId', 'fromUser.id'],
            raw: false
        });

        res.status(200).json({
            success: true,
            data: {
                circle: {
                    id: circle.id,
                    name: circle.circleName,
                    memberCount: circle.members.length
                },
                overall: {
                    totalTransactions: parseInt(totalStats.totalTransactions) || 0,
                    totalSpent: parseFloat(totalStats.totalSpent) || 0,
                    pendingApprovals: pendingCount
                },
                members: circle.members.map(member => {
                    const spending = memberSpending.find(s => s.fromUserId === member.secondaryUserId);
                    return {
                        userId: member.secondaryUserId,
                        name: member.secondaryUser.name,
                        upiId: member.secondaryUser.upiId,
                        limits: {
                            daily: parseFloat(member.dailyLimit),
                            monthly: parseFloat(member.monthlyLimit),
                            dailySpent: parseFloat(member.currentDailySpent),
                            monthlySpent: parseFloat(member.currentMonthlySpent),
                            dailyRemaining: parseFloat(member.dailyLimit) - parseFloat(member.currentDailySpent),
                            monthlyRemaining: parseFloat(member.monthlyLimit) - parseFloat(member.currentMonthlySpent)
                        },
                        spending: {
                            totalTransactions: spending ? parseInt(spending.dataValues.transactionCount) : 0,
                            totalSpent: spending ? parseFloat(spending.dataValues.totalSpent) : 0
                        }
                    };
                })
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get monthly breakdown
// @route   GET /api/analytics/monthly
// @access  Private (PRIMARY only)
const getMonthlyBreakdown = async (req, res, next) => {
    try {
        const { months = 6 } = req.query;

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

        // Calculate date range
        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - parseInt(months));

        const monthlyData = await Transaction.findAll({
            where: {
                circleId: circle.id,
                status: 'COMPLETED',
                createdAt: {
                    [Op.gte]: startDate
                }
            },
            attributes: [
                [sequelize.fn('DATE_FORMAT', sequelize.col('createdAt'), '%Y-%m'), 'month'],
                [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
                [sequelize.fn('SUM', sequelize.col('amount')), 'total']
            ],
            group: [sequelize.fn('DATE_FORMAT', sequelize.col('createdAt'), '%Y-%m')],
            order: [[sequelize.fn('DATE_FORMAT', sequelize.col('createdAt'), '%Y-%m'), 'ASC']],
            raw: true
        });

        res.status(200).json({
            success: true,
            data: monthlyData.map(row => ({
                month: row.month,
                transactionCount: parseInt(row.count),
                totalSpent: parseFloat(row.total)
            }))
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getSummary,
    getMonthlyBreakdown
};
