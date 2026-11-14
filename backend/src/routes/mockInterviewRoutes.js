const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  startMockInterview,
  submitAnswer,
  getMockInterviews,
  getMockInterviewById
} = require('../controllers/mockInterviewController');

router.use(protect);

router.post('/start', startMockInterview);
router.post('/:id/answer', submitAnswer);
router.get('/', getMockInterviews);
router.get('/:id', getMockInterviewById);

module.exports = router;
