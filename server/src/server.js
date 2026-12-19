require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5050;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error('Missing JWT_SECRET. Copy server/.env.example to server/.env and set it.');
    process.exit(1);
  }
  try {
    await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bugtrail');
  } catch (err) {
    console.error('\nCould not connect to MongoDB:', err.message);
    console.error('Make sure MongoDB is running (or run "docker compose up -d"), or set MONGO_URI to a MongoDB Atlas URL in server/.env\n');
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
}

start();
