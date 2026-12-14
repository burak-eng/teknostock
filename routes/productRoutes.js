const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// GET isteği (Listeleme)
router.get('/', productController.tumUrunleriGetir);

// POST isteği (Ekleme)
router.post('/', productController.urunEkle);
// Silme ve Güncelleme Rotaları
router.delete('/:id', productController.urunSil);
router.put('/:id', productController.urunGuncelle);
module.exports = router;