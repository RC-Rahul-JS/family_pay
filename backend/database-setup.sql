# Database Setup Script for MySQL

# Step 1: Open MySQL Command Line or MySQL Workbench

# Step 2: Create the database
CREATE DATABASE IF NOT EXISTS familypay_db;

# Step 3: Verify database is created
SHOW DATABASES;

# Step 4: Select the database
USE familypay_db;

# The tables will be automatically created by Sequelize when you start the backend server.
# You don't need to manually create tables.

# To verify tables after running backend:
# SHOW TABLES;

# Sample queries to check data (after running the application):
# SELECT * FROM users;
# SELECT * FROM circles;
# SELECT * FROM circle_members;
# SELECT * FROM transactions;
