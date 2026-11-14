const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getAnalyticsOverview } = require('../controllers/analyticsController');

router.use(protect);

router.get('/overview', getAnalyticsOverview);

module.exports = router;
