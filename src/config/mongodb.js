const mongoose = require('mongoose');
const dns = require('dns');

// SK Broadband DNS fix
dns.setServers(['8.8.8.8']);

const connectMongoDB = async () => {
  try {
    let uri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';
    // Remove any problematic appName query param if it exists
    if (uri.includes('appName=')) {
      uri = uri.split('appName=')[0].replace(/[&?]$/, '');
    }
    console.log('🌐 Attempting to connect to MongoDB...');
    const conn = await mongoose.connect(uri, {
      family: 4,
      serverSelectionTimeoutMS: 30000,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectMongoDB;
