const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the configured MONGO_URI environment variable.
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/secure_connect_lab4';

  await mongoose.connect(mongoUri);
  console.log(`[db] connected to MongoDB (${mongoose.connection.name})`);
}

module.exports = connectDB;
