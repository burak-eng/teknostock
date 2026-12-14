const db = require('../db');

// Ürünleri Listele
exports.tumUrunleriGetir = async (req, res) => {
    try {
        const sql = `
            SELECT u.urun_id, u.urun_adi, u.barkod, u.satis_fiyati, u.stok_adedi, 
                   k.kategori_adi, t.firma_adi
            FROM urunler u
            LEFT JOIN kategoriler k ON u.kategori_id = k.kategori_id
            LEFT JOIN tedarikciler t ON u.tedarikci_id = t.tedarikci_id
        `;
        const [rows] = await db.query(sql);

        res.status(200).json({
            mesaj: 'Ürün listesi getirildi',
            adet: rows.length,
            urunler: rows
        });
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};

// Yeni Ürün Ekle
exports.urunEkle = async (req, res) => {
    try {
        const { urun_adi, barkod, alis, satis, stok } = req.body;

        await db.query(
            'INSERT INTO urunler (urun_adi, barkod, alis_fiyati, satis_fiyati, stok_adedi) VALUES (?, ?, ?, ?, ?)',
            [urun_adi, barkod, alis, satis, stok]
        );

        res.status(201).json({ mesaj: '✅ Yeni ürün başarıyla eklendi!' });
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};
// --- YENİ EKLENECEK KISIM ---

// Ürün Sil
exports.urunSil = async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM urunler WHERE urun_id = ?', [id]);
        res.status(200).json({ mesaj: 'Ürün silindi.' });
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};

// Ürün Güncelle
exports.urunGuncelle = async (req, res) => {
    try {
        const { id } = req.params;
        const { urun_adi, barkod, alis_fiyati, satis_fiyati, stok_adedi } = req.body;

        const sql = `
            UPDATE urunler 
            SET urun_adi=?, barkod=?, alis_fiyati=?, satis_fiyati=?, stok_adedi=? 
            WHERE urun_id=?
        `;

        await db.query(sql, [urun_adi, barkod, alis_fiyati, satis_fiyati, stok_adedi, id]);

        res.status(200).json({ mesaj: 'Ürün güncellendi.' });
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};