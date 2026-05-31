const Interview = require('../models/interviewModel');

// 면접 예약 (P2P)
exports.scheduleInterview = async (req, res) => {
  try {
    const { partnerId, scheduledAt } = req.body;
    const interview = await Interview.create({
      user: req.user.id,
      partner: partnerId,
      type: 'P2P',
      status: 'In-Progress', // 예약 상태를 따로 두지 않고 진행 중으로 간주 (또는 별도 status 추가 가능)
      scheduledAt
    });

    res.status(201).json({ success: true, data: interview });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 내 예약된 면접 목록 조회
exports.getMyScheduledInterviews = async (req, res) => {
  try {
    const userId = req.user.id;
    const interviews = await Interview.find({
      $or: [{ user: userId }, { partner: userId }],
      type: 'P2P',
      scheduledAt: { $exists: true }
    }).populate('user partner', 'name email');

    res.json({ success: true, data: interviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ... existing code if any ...
// 1. 면접 세션 생성 및 시작
exports.startInterview = async (req, res) => {
  try {
    const { intervieweeId, questionIds } = req.body;
    
    const interview = await Interview.create({
      interviewer: req.user.id,
      interviewee: intervieweeId,
      questions: questionIds || [],
      status: 'In-Progress'
    });

    res.status(201).json({ success: true, data: interview });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. 특정 면접 세션 정보 조회
exports.getInterview = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id)
      .populate('interviewer', 'name email')
      .populate('interviewee', 'name email')
      .populate('questions');

    if (!interview) {
      return res.status(404).json({ success: false, message: '면접 정보를 찾을 수 없습니다.' });
    }

    res.json({ success: true, data: interview });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. 면접 종료 처리
exports.endInterview = async (req, res) => {
  try {
    const interview = await Interview.findByIdAndUpdate(
      req.params.id,
      { status: 'Completed', endTime: Date.now() },
      { new: true }
    );

    res.json({ success: true, data: interview });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. 피드백 작성
exports.addFeedback = async (req, res) => {
  try {
    const { rating, comment, to } = req.body;
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({ success: false, message: '면접 정보를 찾을 수 없습니다.' });
    }

    const feedback = {
      from: req.user.id,
      to,
      rating,
      comment
    };

    interview.feedbacks.push(feedback);
    await interview.save();

    res.json({ success: true, data: interview.feedbacks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. 내가 받은 피드백 목록 조회
exports.getMyFeedbacks = async (req, res) => {
  try {
    const interviews = await Interview.find({
      'feedbacks.to': req.user.id
    }).populate('feedbacks.from', 'name');

    // 모든 인터뷰에서 나에게 온 피드백만 추출
    const myFeedbacks = interviews.reduce((acc, interview) => {
      const received = interview.feedbacks.filter(fb => fb.to.toString() === req.user.id);
      return [...acc, ...received];
    }, []);

    res.json({ success: true, data: myFeedbacks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
