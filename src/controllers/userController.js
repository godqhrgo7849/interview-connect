const Interview = require('../models/interviewModel');
const User = require('../models/userModel');
const mongoose = require('mongoose');

// 내 면접 통계 및 성장 데이터 조회
exports.getMyStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const stats = await Interview.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId), status: 'Completed' } },
      { 
        $group: { 
          _id: null, 
          totalInterviews: { $sum: 1 },
          avgRating: { $avg: "$totalScore" }
        } 
      }
    ]);

    const data = stats.length > 0 ? stats[0] : { totalInterviews: 0, avgRating: 0 };

    res.json({
      success: true,
      data: {
        totalInterviews: data.totalInterviews,
        avgRating: data.avgRating ? data.avgRating.toFixed(1) : "0.0"
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 내 인터뷰 목록 조회
exports.getMyInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .select('type status totalScore createdAt');
    
    res.json({ success: true, data: interviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 모든 사용자 조회 (본인 제외)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user.id } }).select('name email');
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};