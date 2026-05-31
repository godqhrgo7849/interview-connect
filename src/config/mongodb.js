const mongoose = require('mongoose');
const dns = require('dns');

// SK Broadband DNS fix
dns.setServers(['8.8.8.8']);

const connectMongoDB = async () => {
  try {
    const uri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';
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
