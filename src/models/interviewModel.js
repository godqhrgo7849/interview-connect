const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['AI', 'P2P'],
    required: true,
    default: 'AI'
  },
  jobPosition: {
    type: String
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  partner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User' // P2P일 경우 상대방
  },
  status: {
    type: String,
    enum: ['In-Progress', 'Completed'],
    default: 'In-Progress'
  },
  chatLogs: [{
    role: { type: String, enum: ['user', 'model', 'system'] },
    message: String,
    score: { type: Number, default: 0 },
    sentiment: String,
    timestamp: { type: Date, default: Date.now }
  }],
  totalScore: {
    type: Number,
    default: 0
  },
  report: {
    strengths: [String],
    weaknesses: [String],
    improvementTips: [String],
    overallSummary: String
  },
  scheduledAt: {
    type: Date
  },
  feedback: String,
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('Interview', interviewSchema);
