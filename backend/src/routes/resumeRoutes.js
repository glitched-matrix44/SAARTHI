const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  uploadResume,
  getResumes,
  getResumeById,
  setPrimaryResume,
  deleteResume
} = require('../controllers/resumeController');

router.use(protect);

router.post('/upload', upload.single('resume'), uploadResume);
router.get('/', getResumes);
router.get('/:id', getResumeById);
router.patch('/:id/primary', setPrimaryResume);
router.delete('/:id', deleteResume);

module.exports = router;
