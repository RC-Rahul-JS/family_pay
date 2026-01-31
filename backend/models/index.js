const User = require('./User');
const Circle = require('./Circle');
const CircleMember = require('./CircleMember');
const Transaction = require('./Transaction');

// Define relationships

// User - Circle (One-to-One: Primary User owns one Circle)
User.hasOne(Circle, { foreignKey: 'primaryUserId', as: 'ownedCircle' });
Circle.belongsTo(User, { foreignKey: 'primaryUserId', as: 'primaryUser' });

// Circle - CircleMember (One-to-Many)
Circle.hasMany(CircleMember, { foreignKey: 'circleId', as: 'members' });
CircleMember.belongsTo(Circle, { foreignKey: 'circleId', as: 'circle' });

// User - CircleMember (One-to-Many: User can be in multiple circles as secondary)
User.hasMany(CircleMember, { foreignKey: 'secondaryUserId', as: 'circleMemberships' });
CircleMember.belongsTo(User, { foreignKey: 'secondaryUserId', as: 'secondaryUser' });

// User - Transaction (One-to-Many: User makes many transactions)
User.hasMany(Transaction, { foreignKey: 'fromUserId', as: 'transactions' });
Transaction.belongsTo(User, { foreignKey: 'fromUserId', as: 'fromUser' });

// User - Transaction (Approver relationship)
User.hasMany(Transaction, { foreignKey: 'approvedBy', as: 'approvedTransactions' });
Transaction.belongsTo(User, { foreignKey: 'approvedBy', as: 'approver' });

// Circle - Transaction
Circle.hasMany(Transaction, { foreignKey: 'circleId', as: 'transactions' });
Transaction.belongsTo(Circle, { foreignKey: 'circleId', as: 'circle' });

module.exports = {
    User,
    Circle,
    CircleMember,
    Transaction
};
