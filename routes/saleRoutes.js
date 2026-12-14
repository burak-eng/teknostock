const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');

// POST isteği gelince satışı yap
router.post('/', saleController.satisYap);

module.exports = router;