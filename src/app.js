const dotenv = require('dotenv');
const path = require('path');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const express = require('express');

// Load env vars
const envPath = path.join(__dirname, '../.env');
const fs = require('fs');

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  // In production, variables are typically injected via the host/container system
  console.log('ℹ️ No .env file found. Using system environment variables.');
}

const connectMongoDB = require('./config/mongodb');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Connect Database
connectMongoDB();

// Monitoring (Only in production)
if (process.env.NODE_ENV === 'production') {
  require('./utils/monitor')();
}

// Routes
const authRoutes = require('./routes/authRoutes');
const questionRoutes = require('./routes/questionRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const userRoutes = require('./routes/userRoutes');
const aiRoutes = require('./routes/aiRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', aiRoutes);

// Socket.io setup
const socketHandler = require('./socket/socketHandler');
socketHandler(io);

// Routes Placeholder
app.get('/', (req, res) => {
  res.send('Interview Connect API is running...');
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
}

module.exports = app;
