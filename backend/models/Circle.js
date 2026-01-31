const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Circle = sequelize.define('Circle', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    circleName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: 'My Family Circle'
    },
    primaryUserId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        references: {
            model: 'users',
            key: 'id'
        },
        onDelete: 'CASCADE'
    }
}, {
    tableName: 'circles',
    timestamps: true
});

module.exports = Circle;
