const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Giriş yapma rotası
router.post('/login', userController.girisYap);

module.exports = router;