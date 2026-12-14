const db = require('../db');

// 1. Özet Rapor (Dashboard İçin)
exports.ozetRaporGetir = async (req, res) => {
    try {
        const connection = await db.getConnection();

        const [ciroSonuc] = await connection.query('SELECT SUM(toplam_tutar) as toplam_ciro FROM satislar');
        const [urunSonuc] = await connection.query('SELECT COUNT(*) as toplam_urun FROM urunler');
        const [kritikSonuc] = await connection.query('SELECT COUNT(*) as kritik_sayi FROM urunler WHERE stok_adedi < 5');
        const [sonSatislar] = await connection.query(`
            SELECT s.satis_kodu, s.toplam_tutar, s.satis_tarihi 
            FROM satislar s 
            ORDER BY s.satis_id DESC 
            LIMIT 5
        `);

        connection.release();

        res.status(200).json({
            ciro: ciroSonuc[0].toplam_ciro || 0,
            urunSayisi: urunSonuc[0].toplam_urun || 0,
            kritikStok: kritikSonuc[0].kritik_sayi || 0,
            sonSatislar: sonSatislar
        });

    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};

// 2. Tüm Satış Geçmişi (Liste İçin)
exports.tumSatislar = async (req, res) => {
    try {
        const connection = await db.getConnection();
        const [rows] = await connection.query('SELECT * FROM satislar ORDER BY satis_tarihi DESC');
        connection.release();
        res.status(200).json(rows);
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};

// 3. Satış Detayı (Fiş İçeriği İçin)
exports.satisDetay = async (req, res) => {
    try {
        const { id } = req.params;
        const connection = await db.getConnection();

        const sql = `
            SELECT d.adet, d.birim_fiyat, d.toplam_fiyat, u.urun_adi, u.barkod
            FROM satis_detaylari d
            LEFT JOIN urunler u ON d.urun_id = u.urun_id
            WHERE d.satis_id = ?
        `;
        const [rows] = await connection.query(sql, [id]);
        connection.release();

        res.status(200).json(rows);
    } catch (error) {
        res.status(500).json({ hata: error.message });
    }
};