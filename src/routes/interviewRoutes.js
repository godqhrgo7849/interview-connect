const express = require('express');
const router = express.Router();
const { 
  startInterview, 
  getInterview, 
  endInterview, 
  addFeedback, 
  getMyFeedbacks,
  scheduleInterview,
  getMyScheduledInterviews
} = require('../controllers/interviewController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // 모든 면접 관련 API는 로그인 필요

router.post('/schedule', scheduleInterview);
router.get('/my-schedules', getMyScheduledInterviews);
router.post('/', startInterview);
router.get('/me/feedbacks', getMyFeedbacks);
router.get('/:id', getInterview);
router.patch('/:id/end', endInterview);
router.post('/:id/feedbacks', addFeedback);

module.exports = router;