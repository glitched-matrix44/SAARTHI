const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  getProfile,
  updateProfile,
  changePassword,
  signOutAllDevices,
  exportCareerData,
  clearScanHistory,
  uploadAvatar
} = require('../controllers/userController');

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/change-password', changePassword);
router.post('/signout-all', signOutAllDevices);
router.get('/export-data', exportCareerData);
router.delete('/clear-scan-history', clearScanHistory);
router.post('/avatar', upload.single('avatar'), uploadAvatar);

module.exports = router;
