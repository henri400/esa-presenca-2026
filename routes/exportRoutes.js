const express = require('express');
const router = express.Router();
const { requireAdmin } = require('../middleware/authMiddleware');
const exportController = require('../controllers/exportController');

router.get('/csv', requireAdmin, exportController.exportarCSV);

module.exports = router;
