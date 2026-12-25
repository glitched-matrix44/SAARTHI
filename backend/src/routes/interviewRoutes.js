const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  generateQuestions,
  getSavedPreps,
  getSavedPrepById,
  deleteSavedPrep,
  getCompaniesAndRoles,
  toggleSaveQuestion
} = require('../controllers/interviewController');

router.use(protect);

router.post('/generate', generateQuestions);
router.get('/saved', getSavedPreps);
router.get('/saved/:id', getSavedPrepById);
router.delete('/saved/:id', deleteSavedPrep);
router.get('/companies-roles', getCompaniesAndRoles);
router.post('/toggle-save', toggleSaveQuestion);

module.exports = router;
