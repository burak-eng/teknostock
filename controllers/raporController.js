const db = require('../db');

exports.ozetGetir = async (req, res) => {
    console.log(">>> Rapor isteği geldi..."); // 1. İsteği gördük mü?

    try {
        const connection = await db.getConnection();
        console.log(">>> Veritabanı bağlantısı başarılı.");

        // 1. Ciro
        const [ciroSonuc] = await connection.query('SELECT IFNULL(SUM(toplam_tutar), 0) as ciro, COUNT(*) as satis_sayisi FROM satislar');
        console.log(">>> Ciro sorgusu bitti:", ciroSonuc[0]);

        // 2. Ürün Sayısı
        const [urunSonuc] = await connection.query('SELECT COUNT(*) as urun_sayisi FROM urunler');

        // 3. Kritik Stok
        const [stokSonuc] = await connection.query('SELECT COUNT(*) as kritik_sayi FROM urunler WHERE stok_adedi < 5');

        // 4. Son Satışlar (En riskli kısım burası)
        console.log(">>> Son satışlar çekiliyor...");

        // Şemana göre birebir doğru sorgu:
        const [sonSatislar] = await connection.query(`
            SELECT 
                s.satis_id, 
                s.satis_kodu, 
                s.toplam_tutar, 
                s.satis_tarihi as tarih, 
                k.ad_soyad 
            FROM satislar s 
            JOIN kullanicilar k ON s.kullanici_id = k.kullanici_id 
            ORDER BY s.satis_id DESC 
            LIMIT 5
        `);
        console.log(`>>> Son satışlar bitti. ${sonSatislar.length} adet bulundu.`);

        connection.release();

        res.json({
            ciro: ciroSonuc[0].ciro,
            satisSayisi: ciroSonuc[0].satis_sayisi,
            urunSayisi: urunSonuc[0].urun_sayisi,
            kritikStok: stokSonuc[0].kritik_sayi,
            sonSatislar: sonSatislar
        });

    } catch (error) {
        console.error("!!! RAPOR HATASI (Terminali Oku):", error); // Terminale kırmızı yazar
        res.status(500).json({ hata: error.message || 'Veritabanı hatası oluştu.' });
    }
};