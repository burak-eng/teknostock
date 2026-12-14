const db = require('../db');

// 1. TÜM ÜRÜNLERİ GETİR
exports.tumUrunleriGetir = async (req, res) => {
    try {
        const [urunler] = await db.query('SELECT * FROM urunler ORDER BY urun_id DESC');
        res.json({ urunler });
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};

// 2. YENİ ÜRÜN EKLE
exports.urunEkle = async (req, res) => {
    try {
        const { urun_adi, barkod, satis_fiyati, stok_adedi } = req.body;

        const [sonuc] = await db.query(
            'INSERT INTO urunler (urun_adi, barkod, satis_fiyati, stok_adedi) VALUES (?, ?, ?, ?)',
            [urun_adi, barkod, satis_fiyati, stok_adedi]
        );

        res.json({ mesaj: 'Ürün eklendi!', id: sonuc.insertId });
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};

// 3. ÜRÜN SİL
exports.urunSil = async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM urunler WHERE urun_id = ?', [id]);
        res.json({ mesaj: 'Ürün silindi.' });
    } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            res.status(400).json({ hata: 'Bu ürünün geçmiş satışları var, SİLEMEZSİNİZ!' });
        } else {
            res.status(500).json({ hata: error.message });
        }
    }
};

// 4. ÜRÜN GÜNCELLE
exports.urunGuncelle = async (req, res) => {
    try {
        const { id } = req.params;
        const { urun_adi, barkod, satis_fiyati, stok_adedi } = req.body;

        await db.query(
            'UPDATE urunler SET urun_adi=?, barkod=?, satis_fiyati=?, stok_adedi=? WHERE urun_id=?',
            [urun_adi, barkod, satis_fiyati, stok_adedi, id]
        );

        res.json({ mesaj: 'Ürün güncellendi.' });
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};