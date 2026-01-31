const { Circle, CircleMember, User } = require('../models');
const { Op } = require('sequelize');

// @desc    Create a new circle
// @route   POST /api/circle/create
// @access  Private (PRIMARY only)
const createCircle = async (req, res, next) => {
    try {
        const { circleName } = req.body;

        // Check if user already has a circle
        const existingCircle = await Circle.findOne({
            where: { primaryUserId: req.user.id }
        });

        if (existingCircle) {
            return res.status(400).json({
                success: false,
                message: 'You already have a circle created'
            });
        }

        // Create circle
        const circle = await Circle.create({
            circleName: circleName || 'My Family Circle',
            primaryUserId: req.user.id
        });

        res.status(201).json({
            success: true,
            message: 'Circle created successfully',
            data: circle
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Add member to circle
// @route   POST /api/circle/add-member
// @access  Private (PRIMARY only)
const addMember = async (req, res, next) => {
    try {
        const { secondaryUserId, dailyLimit, monthlyLimit } = req.body;

        // Get primary user's circle
        const circle = await Circle.findOne({
            where: { primaryUserId: req.user.id }
        });

        if (!circle) {
            return res.status(404).json({
                success: false,
                message: 'Please create a circle first'
            });
        }

        // Check if secondary user exists
        const secondaryUser = await User.findByPk(secondaryUserId);

        if (!secondaryUser) {
            return res.status(404).json({
                success: false,
                message: 'Secondary user not found'
            });
        }

        // Check if user is already a member
        const existingMember = await CircleMember.findOne({
            where: {
                circleId: circle.id,
                secondaryUserId
            }
        });

        if (existingMember) {
            return res.status(400).json({
                success: false,
                message: 'User is already a member of this circle'
            });
        }

        // Add member
        const member = await CircleMember.create({
            circleId: circle.id,
            secondaryUserId,
            dailyLimit: dailyLimit || 1000,
            monthlyLimit: monthlyLimit || 10000,
            currentDailySpent: 0,
            currentMonthlySpent: 0,
            lastResetDate: new Date()
        });

        // Fetch complete member data
        const memberData = await CircleMember.findByPk(member.id, {
            include: [
                {
                    model: User,
                    as: 'secondaryUser',
                    attributes: ['id', 'name', 'email', 'phone', 'upiId', 'isMinor']
                }
            ]
        });

        res.status(201).json({
            success: true,
            message: 'Member added successfully',
            data: memberData
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Remove member from circle
// @route   DELETE /api/circle/remove-member/:memberId
// @access  Private (PRIMARY only)
const removeMember = async (req, res, next) => {
    try {
        const { memberId } = req.params;

        // Get primary user's circle
        const circle = await Circle.findOne({
            where: { primaryUserId: req.user.id }
        });

        if (!circle) {
            return res.status(404).json({
                success: false,
                message: 'Circle not found'
            });
        }

        // Find and delete member
        const member = await CircleMember.findOne({
            where: {
                id: memberId,
                circleId: circle.id
            }
        });

        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found in your circle'
            });
        }

        await member.destroy();

        res.status(200).json({
            success: true,
            message: 'Member removed successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Set/Update spending limits
// @route   PUT /api/circle/set-limit/:memberId
// @access  Private (PRIMARY only)
const setLimit = async (req, res, next) => {
    try {
        const { memberId } = req.params;
        const { dailyLimit, monthlyLimit } = req.body;

        // Get primary user's circle
        const circle = await Circle.findOne({
            where: { primaryUserId: req.user.id }
        });

        if (!circle) {
            return res.status(404).json({
                success: false,
                message: 'Circle not found'
            });
        }

        // Find member
        const member = await CircleMember.findOne({
            where: {
                id: memberId,
                circleId: circle.id
            }
        });

        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found in your circle'
            });
        }

        // Update limits
        if (dailyLimit !== undefined) member.dailyLimit = dailyLimit;
        if (monthlyLimit !== undefined) member.monthlyLimit = monthlyLimit;

        await member.save();

        res.status(200).json({
            success: true,
            message: 'Limits updated successfully',
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all circle members
// @route   GET /api/circle/members
// @access  Private (PRIMARY only)
const getMembers = async (req, res, next) => {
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
                            attributes: ['id', 'name', 'email', 'phone', 'upiId', 'isMinor']
                        }
                    ]
                }
            ]
        });

        if (!circle) {
            return res.status(404).json({
                success: false,
                message: 'No circle found. Please create a circle first.'
            });
        }

        res.status(200).json({
            success: true,
            data: circle
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get circle info for secondary user
// @route   GET /api/circle/my-circle
// @access  Private (SECONDARY only)
const getMyCircle = async (req, res, next) => {
    try {
        const membership = await CircleMember.findOne({
            where: { secondaryUserId: req.user.id },
            include: [
                {
                    model: Circle,
                    as: 'circle',
                    include: [
                        {
                            model: User,
                            as: 'primaryUser',
                            attributes: ['id', 'name', 'phone', 'upiId']
                        }
                    ]
                }
            ]
        });

        if (!membership) {
            return res.status(404).json({
                success: false,
                message: 'You are not part of any circle yet'
            });
        }

        res.status(200).json({
            success: true,
            data: membership
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createCircle,
    addMember,
    removeMember,
    setLimit,
    getMembers,
    getMyCircle
};
