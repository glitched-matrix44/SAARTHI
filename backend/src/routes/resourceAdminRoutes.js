const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  getResources,
  createResource,
  importQuestionBank,
  uploadPdfResource,
  updateResource,
  deleteResource
} = require('../controllers/resourceAdminController');

router.use(protect);

router.get('/', getResources);
router.post('/', createResource);
router.post('/import', importQuestionBank);
router.post('/upload-pdf', upload.single('document'), uploadPdfResource);
router.put('/:id', updateResource);
router.delete('/:id', deleteResource);

module.exports = router;
