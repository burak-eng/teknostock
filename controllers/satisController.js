const db = require('../db');

exports.satisYap = async (req, res) => {
    const connection = await db.getConnection();

    try {
        // Frontend'den gelen veriyi al
        const { sepet, toplamTutar, kullanici_id } = req.body;

        // 1. Rastgele Satış Kodu Üret (Örn: POS-837291)
        const satisKodu = 'POS-' + Math.floor(100000 + Math.random() * 900000);

        // 2. İşlemi (Transaction) Başlat
        // (Hata olursa yarım yamalak kayıt yapmaz, her şeyi geri alır)
        await connection.beginTransaction();

        // 3. Ana Satışı Kaydet (Senin tablo yapına göre)
        // musteri_id şimdilik NULL gidiyor (Anonim satış)
        // odeme_yontemi varsayılan 'nakit'
        const [satisSonuc] = await connection.query(
            'INSERT INTO satislar (satis_kodu, kullanici_id, toplam_tutar, odeme_yontemi) VALUES (?, ?, ?, ?)',
            [satisKodu, kullanici_id, toplamTutar, 'nakit']
        );

        const yeniSatisId = satisSonuc.insertId;

        // 4. Sepetteki her ürünü tek tek kaydet ve stoğu düş
        for (const urun of sepet) {
            // A. Detay tablosuna ekle (Tablo adın: satis_detaylari)
            await connection.query(
                'INSERT INTO satis_detaylari (satis_id, urun_id, adet, birim_fiyat, toplam_fiyat) VALUES (?, ?, ?, ?, ?)',
                [yeniSatisId, urun.id, urun.adet, urun.fiyat, urun.toplam]
            );

            // B. Stoktan düş
            await connection.query(
                'UPDATE urunler SET stok_adedi = stok_adedi - ? WHERE urun_id = ?',
                [urun.adet, urun.id]
            );
        }

        // 5. Her şey yolunda, işlemi onayla
        await connection.commit();

        console.log(`✅ Satış Başarılı! Kod: ${satisKodu} Tutar: ${toplamTutar} TL`);
        res.status(200).json({ mesaj: 'Satış başarılı!', satisKodu: satisKodu });

    } catch (error) {
        // Hata varsa her şeyi geri al (Rollback)
        await connection.rollback();
        console.error("Satış Hatası:", error);
        res.status(500).json({ hata: 'Satış işlemi sırasında bir hata oluştu.' });
    } finally {
        connection.release();
    }
};