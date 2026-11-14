const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  getDocuments,
  uploadDocument,
  downloadDocument,
  deleteDocument
} = require('../controllers/documentController');

router.use(protect);

router.get('/', getDocuments);
router.post('/upload', upload.single('document'), uploadDocument);
router.get('/:id/download', downloadDocument);
router.delete('/:id', deleteDocument);

module.exports = router;
