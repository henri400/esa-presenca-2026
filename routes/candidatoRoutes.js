const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const candidatoController = require('../controllers/candidatoController');

router.get('/buscar', requireAuth, candidatoController.buscar);

module.exports = router;
