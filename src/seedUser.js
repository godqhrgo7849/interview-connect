const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');
const dns = require('dns');
const User = require('./models/userModel');

// SK Broadband DNS fix
dns.setServers(['8.8.8.8']);

// Load env vars
dotenv.config({ path: path.join(__dirname, '../.env') });

const seedUser = async () => {
  try {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is not defined in .env file');
    }

    console.log('🚀 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB for user seeding');

    // 1. Check if test user already exists
    const existingUser = await User.findOne({ email: 'test@gmail.com' });
    if (existingUser) {
      console.log('ℹ️ Test user already exists. Removing and recreating...');
      await User.deleteOne({ email: 'test@gmail.com' });
    }

    // 2. Create test user
    const testUser = await User.create({
      name: '테스터',
      email: 'test@gmail.com',
      password: 'password123', // Model will hash this automatically in pre-save
      desiredJob: '백엔드 개발자'
    });

    console.log('✨ Test user created successfully!');
    console.log('-----------------------------------');
    console.log('Email: test@gmail.com');
    console.log('Password: password123');
    console.log('-----------------------------------');

    process.exit();
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedUser();
