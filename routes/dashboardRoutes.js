const express = require('express');
const router = express.Router();
const { requireAdmin } = require('../middleware/authMiddleware');
const dashboardController = require('../controllers/dashboardController');

router.get('/stats', requireAdmin, dashboardController.stats);

module.exports = router;
