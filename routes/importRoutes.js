const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const { requireAdmin } = require('../middleware/authMiddleware');
const importController = require('../controllers/importController');

const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

router.post('/csv', requireAdmin, upload.single('arquivo'), importController.importarCSV);

module.exports = router;
