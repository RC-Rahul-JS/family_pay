const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Transaction = sequelize.define('Transaction', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    fromUserId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    toUpiId: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
            min: 1
        }
    },
    status: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'FAILED'),
        allowNull: false,
        defaultValue: 'PENDING'
    },
    description: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    transactionRef: {
        type: DataTypes.STRING(100),
        unique: true,
        allowNull: true
    },
    approvedBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    approvedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    circleId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'circles',
            key: 'id'
        }
    }
}, {
    tableName: 'transactions',
    timestamps: true
});

module.exports = Transaction;
