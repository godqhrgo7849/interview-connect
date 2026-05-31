const express = require('express');
const router = express.Router();
const { getRandomQuestions, createQuestion } = require('../controllers/questionController');
const { protect } = require('../middleware/authMiddleware');

// 모든 사용자(로그인 권장)가 질문을 랜덤으로 조회할 수 있음
router.get('/', getRandomQuestions);

// 질문 생성은 일단 열어둠 (테스트용)
router.post('/', createQuestion);

module.exports = router;
