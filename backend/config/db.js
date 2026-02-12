const mongoose = require('mongoose');

const connectDB = async () => {
  const maxRetries = 5;
  for (let i = 1; i <= maxRetries; i++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI);
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      return;
    } catch (error) {
      console.error(`❌ MongoDB Connection Error (attempt ${i}/${maxRetries}): ${error.message}`);
      if (i === maxRetries) {
        console.error('💀 Could not connect to MongoDB after all retries. Server will continue but DB operations will fail.');
      } else {
        console.log(`⏳ Retrying in 5 seconds...`);
        await new Promise(r => setTimeout(r, 5000));
      }
    }
  }
};

module.exports = connectDB;
