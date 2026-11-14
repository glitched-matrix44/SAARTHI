const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  generateQuestions,
  getSavedPreps,
  toggleSaveQuestion
} = require('../controllers/interviewController');

router.use(protect);

router.post('/generate', generateQuestions);
router.get('/saved', getSavedPreps);
router.post('/toggle-save', toggleSaveQuestion);

module.exports = router;
