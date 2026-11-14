const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  optimizeResume,
  saveTailoredVersion,
  getTailoredVersions,
  generateCoverLetter,
  getCoverLetters
} = require('../controllers/tailoringController');

router.use(protect);

router.post('/optimize', optimizeResume);
router.post('/save-version', saveTailoredVersion);
router.get('/versions', getTailoredVersions);
router.post('/cover-letter', generateCoverLetter);
router.get('/cover-letters', getCoverLetters);

module.exports = router;
