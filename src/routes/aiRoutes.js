const express = require('express');
const router = express.Router();
const { chatWithAI, getInterviewResult } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.post('/chat', protect, chatWithAI);
router.get('/result/:id', protect, getInterviewResult);

module.exports = router;
