const db = require('../db');

exports.satisYap = async (req, res) => {
    // Frontend'den gelen sepet verisi
    const { sepet, toplamTutar } = req.body;
    const kullaniciId = 1;

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const fisKodu = 'S-' + Date.now();

        const [satisSonuc] = await connection.query(
            'INSERT INTO satislar (satis_kodu, kullanici_id, toplam_tutar) VALUES (?, ?, ?)',
            [fisKodu, kullaniciId, toplamTutar]
        );

        const satisId = satisSonuc.insertId;

        for (const urun of sepet) {
            await connection.query(
                'INSERT INTO satis_detaylari (satis_id, urun_id, adet, birim_fiyat, toplam_fiyat) VALUES (?, ?, ?, ?, ?)',
                [satisId, urun.id, urun.adet, urun.fiyat, urun.toplam]
            );

            await connection.query(
                'UPDATE urunler SET stok_adedi = stok_adedi - ? WHERE urun_id = ?',
                [urun.adet, urun.id]
            );
        }

        await connection.commit();
        res.status(200).json({ mesaj: '✅ Satış başarıyla tamamlandı!', fisKodu: fisKodu });

    } catch (error) {
        await connection.rollback();
        console.error("Satış Hatası:", error);
        res.status(500).json({ hata: 'Satış işlemi başarısız oldu.' });
    } finally {
        connection.release();
    }
};