const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const presencaController = require('../controllers/presencaController');

router.post('/confirmar', requireAuth, presencaController.confirmar);

module.exports = router;
