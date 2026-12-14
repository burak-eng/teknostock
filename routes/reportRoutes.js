const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// Özet Rapor (Dashboard)
router.get('/ozet', reportController.ozetRaporGetir);

// Geçmiş Satışlar Listesi
router.get('/list', reportController.tumSatislar);

// Fiş Detayı
router.get('/detay/:id', reportController.satisDetay);

module.exports = router;