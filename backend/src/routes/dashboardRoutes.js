const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getDashboardStats, getDashboardTrends } = require('../controllers/dashboardController');

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/trends', getDashboardTrends);

module.exports = router;
