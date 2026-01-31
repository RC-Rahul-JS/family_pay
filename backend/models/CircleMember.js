const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CircleMember = sequelize.define('CircleMember', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    circleId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'circles',
            key: 'id'
        },
        onDelete: 'CASCADE'
    },
    secondaryUserId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        },
        onDelete: 'CASCADE'
    },
    dailyLimit: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 1000.00,
        validate: {
            min: 0
        }
    },
    monthlyLimit: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 10000.00,
        validate: {
            min: 0
        }
    },
    currentDailySpent: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0.00,
        validate: {
            min: 0
        }
    },
    currentMonthlySpent: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0.00,
        validate: {
            min: 0
        }
    },
    lastResetDate: {
        type: DataTypes.DATEONLY,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'circle_members',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['circleId', 'secondaryUserId']
        }
    ]
});

module.exports = CircleMember;
