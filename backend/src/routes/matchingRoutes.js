const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  analyzeJobMatch,
  getMatchHistory,
  getMatchById
} = require('../controllers/matchingController');

router.use(protect);

router.post('/analyze', analyzeJobMatch);
router.get('/history', getMatchHistory);
router.get('/:id', getMatchById);

module.exports = router;
