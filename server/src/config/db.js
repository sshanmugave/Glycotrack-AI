const mongoose = require('mongoose');

/**
 * Connects to MongoDB using Mongoose with clean failure handling.
 * Never logs raw connection URIs so credentials cannot leak into logs.
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MongoDB connection URI is required.');
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    return conn;
  } catch (err) {
    throw new Error(`MongoDB connection failed: ${err.message}`);
  }
}

/**
 * Gracefully closes the active Mongoose connection.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
