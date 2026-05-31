const express = require('express');
const router = express.Router();
const { getMyStats, getMyInterviews, getAllUsers } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.get('/me/stats', protect, getMyStats);
router.get('/me/interviews', protect, getMyInterviews);
router.get('/all', protect, getAllUsers);

module.exports = router;
