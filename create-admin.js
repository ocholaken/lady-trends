const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import User model
const User = require('./models/User');

async function createAdminUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ladies-fashion', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('Connected to MongoDB');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ email: 'admin@ladiesfashion.com' });
    
    if (existingAdmin) {
      console.log('Admin user already exists!');
      console.log('Email:', existingAdmin.email);
      console.log('Role:', existingAdmin.role);
      console.log('You can now login with: admin@ladiesfashion.com / admin123456');
      process.exit(0);
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash('admin123456', saltRounds);

    // Create admin user
    const adminUser = new User({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@ladiesfashion.com',
      password: hashedPassword,
      role: 'admin',
      emailVerified: true,
      twoFactorAuth: {
        enabled: false,
        secret: null
      }
    });

    // Save admin user
    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: admin@ladiesfashion.com');
    console.log('🔑 Password: admin123456');
    console.log('👑 Role: admin');
    console.log('');
    console.log('🚀 You can now login to your frontend at: http://localhost:3000/login');
    console.log('🎯 After login, you\'ll have access to the admin dashboard!');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

createAdminUser(); 