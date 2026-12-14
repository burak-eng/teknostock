const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// --- BAŞLANGIÇ KONTROLLERİ ---
async function sistemKontrol() {
    try {
        const connection = await db.getConnection();
        await connection.query(`
            CREATE TABLE IF NOT EXISTS giderler (
                gider_id INT AUTO_INCREMENT PRIMARY KEY,
                baslik VARCHAR(255) NOT NULL,
                tutar DECIMAL(10,2) NOT NULL,
                kategori VARCHAR(50) DEFAULT 'Genel',
                tarih DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        connection.release();
        console.log("✅ Veritabanı bağlantısı başarılı.");
    } catch (error) { console.error("❌ Veritabanı Hatası:", error); }
}
sistemKontrol();
// ==========================================
// 📊 DASHBOARD & GRAFİK API'LERİ (TAM VE GÜNCEL)
// ==========================================

app.get('/api/rapor', async (req, res) => {
    try {
        const { baslangic, bitis } = req.query;
        let tFiltre = ""; let gFiltre = ""; let params = [];
        if (baslangic && bitis) {
            tFiltre = " WHERE DATE(satis_tarihi) BETWEEN ? AND ?";
            gFiltre = " WHERE DATE(tarih) BETWEEN ? AND ?";
            params.push(baslangic, bitis);
        }

        const [ciro] = await db.query(`SELECT IFNULL(SUM(toplam_tutar), 0) as val FROM satislar ${tFiltre}`, params);
        const [gider] = await db.query(`SELECT IFNULL(SUM(tutar), 0) as val FROM giderler ${gFiltre}`, params);
        const [sayi] = await db.query(`SELECT COUNT(*) as val FROM satislar ${tFiltre}`, params);

        const [bugunCiro] = await db.query('SELECT IFNULL(SUM(toplam_tutar), 0) as val FROM satislar WHERE DATE(satis_tarihi) = CURDATE()');
        const [bugunSayi] = await db.query('SELECT COUNT(*) as val FROM satislar WHERE DATE(satis_tarihi) = CURDATE()');
        const [son] = await db.query(`SELECT satis_kodu, toplam_tutar, satis_tarihi FROM satislar ORDER BY satis_id DESC LIMIT 5`);

        res.json({ ciro: ciro[0]?.val || 0, toplamGider: gider[0]?.val || 0, netKar: (ciro[0]?.val || 0) - (gider[0]?.val || 0), satisSayisi: sayi[0]?.val || 0, bugunCiro: bugunCiro[0]?.val || 0, bugunSayi: bugunSayi[0]?.val || 0, sonSatislar: son || [] });
    } catch (e) { res.json({ ciro: 0, toplamGider: 0, netKar: 0, satisSayisi: 0, bugunCiro: 0, bugunSayi: 0, sonSatislar: [] }); }
});

app.get('/api/rapor/trend', async (req, res) => {
    try {
        const { baslangic, bitis } = req.query; let filtre = ""; let params = [];
        if (baslangic && bitis) { filtre = " WHERE DATE(satis_tarihi) BETWEEN ? AND ?"; params.push(baslangic, bitis); }
        const [rows] = await db.query(`SELECT DATE_FORMAT(satis_tarihi, '%d.%m') as tarih, SUM(toplam_tutar) as ciro FROM satislar ${filtre} GROUP BY DATE(satis_tarihi) ORDER BY satis_tarihi DESC LIMIT 7`, params);
        res.json(rows.reverse());
    } catch (e) { res.json([]); }
});

app.get('/api/rapor/pasta', async (req, res) => {
    try {
        const { baslangic, bitis } = req.query; let filtre = ""; let params = [];
        if (baslangic && bitis) { filtre = " WHERE DATE(satis_tarihi) BETWEEN ? AND ?"; params.push(baslangic, bitis); }
        const [rows] = await db.query(`SELECT odeme_yontemi, COUNT(*) as sayi FROM satislar ${filtre} GROUP BY odeme_yontemi`, params);
        res.json(rows);
    } catch (e) { res.json([]); }
});

// YENİ: En Çok Servise Gelen Cihazlar (Teknik Servis Analizi)
app.get('/api/rapor/arizali-modeller', async (req, res) => {
    try {
        const { baslangic, bitis } = req.query; let filtre = ""; let params = [];
        if (baslangic && bitis) { filtre = " WHERE DATE(giris_tarihi) BETWEEN ? AND ?"; params.push(baslangic, bitis); }

        const [rows] = await db.query(`SELECT cihaz_model, COUNT(*) as sayi FROM teknik_servis ${filtre} GROUP BY cihaz_model ORDER BY sayi DESC LIMIT 5`, params);
        res.json(rows);
    } catch (e) { res.json([]); }
});

app.get('/api/rapor/top-urunler', async (req, res) => {
    try {
        const { baslangic, bitis } = req.query; let filtre = ""; let params = [];
        if (baslangic && bitis) { filtre = " WHERE DATE(s.satis_tarihi) BETWEEN ? AND ?"; params.push(baslangic, bitis); }
        const [rows] = await db.query(`SELECT u.urun_adi, SUM(sd.adet) as adet FROM satis_detaylari sd JOIN urunler u ON sd.urun_id = u.urun_id JOIN satislar s ON sd.satis_id = s.satis_id ${filtre} GROUP BY sd.urun_id ORDER BY adet DESC LIMIT 5`, params);
        res.json(rows);
    } catch (e) { res.json([]); }
});

app.get('/api/rapor/gider-dagilimi', async (req, res) => {
    try {
        const { baslangic, bitis } = req.query; let filtre = ""; let params = [];
        if (baslangic && bitis) { filtre = " WHERE DATE(tarih) BETWEEN ? AND ?"; params.push(baslangic, bitis); }
        const [rows] = await db.query(`SELECT kategori, SUM(tutar) as toplam FROM giderler ${filtre} GROUP BY kategori`, params);
        res.json(rows);
    } catch (e) { res.json([]); }
});

app.get('/api/rapor/kritik', async (req, res) => {
    try { const [rows] = await db.query('SELECT urun_adi, stok_adedi FROM urunler WHERE stok_adedi < 5 ORDER BY stok_adedi ASC LIMIT 5'); res.json(rows); } catch (e) { res.json([]); }
});

app.get('/api/rapor/servis-durum', async (req, res) => {
    try { const [rows] = await db.query('SELECT durum, COUNT(*) as sayi FROM teknik_servis GROUP BY durum'); res.json(rows); } catch (e) { res.json([]); }
});


// ==========================================
// API ROUTES (STANDART İŞLEMLER)
// ==========================================

// Müşteri İşlemleri
app.get('/api/musteriler', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM musteriler ORDER BY ad_soyad ASC');
        res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Kampanya İşlemleri
app.get('/api/kampanyalar', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM kampanyalar WHERE aktif = 1');
        res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Satış İşlemleri
app.post('/api/satislar', async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { sepet, musteriId, kampanyaId, odemeler, toplamTutar, iskontoTutar } = req.body;
        const kullanici = req.session && req.session.kullanici ? req.session.kullanici.id : 1;
        const satisKodu = 'TS-' + Math.floor(1000000 + Math.random() * 9000000);
        const anaOdemeYontemi = odemeler && odemeler.length > 1 ? 'Çoklu Ödeme' : (odemeler ? odemeler[0].tur : 'Nakit');

        const [result] = await connection.query(
            'INSERT INTO satislar (satis_kodu, kullanici_id, musteri_id, kampanya_id, toplam_tutar, iskonto, odeme_yontemi, satis_tarihi) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
            [satisKodu, kullanici, musteriId || null, kampanyaId || null, toplamTutar, iskontoTutar || 0, anaOdemeYontemi]
        );
        const satisId = result.insertId;

        if (odemeler && odemeler.length > 0) {
            for (const odeme of odemeler) {
                await connection.query('INSERT INTO satis_odemeler (satis_id, odeme_turu, tutar) VALUES (?, ?, ?)', [satisId, odeme.tur, odeme.tutar]);
            }
        }

        for (const urun of sepet) {
            const seriNoStr = urun.seriNolar ? urun.seriNolar.join(', ') : '';
            await connection.query(
                'INSERT INTO satis_detaylari (satis_id, urun_id, adet, birim_fiyat, toplam_fiyat, seri_nolar) VALUES (?, ?, ?, ?, ?, ?)',
                [satisId, urun.id, urun.adet, urun.fiyat, urun.adet * urun.fiyat, seriNoStr]
            );
            await connection.query('UPDATE urunler SET stok_adedi = stok_adedi - ? WHERE urun_id = ?', [urun.adet, urun.id]);
        }

        await connection.commit();
        res.json({ message: 'Satış başarılı.', satisId: satisId });

    } catch (error) {
        await connection.rollback();
        console.error("Satış Hatası:", error);
        res.status(500).json({ error: 'İşlem sırasında hata oluştu.' });
    } finally {
        connection.release();
    }
});

// İade İşlemi
app.post('/api/satis/iade/:id', async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const satisId = req.params.id;

        const [detaylar] = await connection.query('SELECT urun_id, adet FROM satis_detaylari WHERE satis_id = ?', [satisId]);
        if (detaylar.length === 0) throw new Error("Kayıt bulunamadı.");

        for (const urun of detaylar) {
            await connection.query('UPDATE urunler SET stok_adedi = stok_adedi + ? WHERE urun_id = ?', [urun.adet, urun.urun_id]);
        }

        await connection.query(`UPDATE satislar SET satis_kodu = CONCAT(satis_kodu, ' (İADE)'), toplam_tutar = 0 WHERE satis_id = ?`, [satisId]);

        await connection.commit();
        res.json({ mesaj: 'İade işlemi tamamlandı.' });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ hata: error.message });
    } finally {
        connection.release();
    }
});

app.get('/api/rapor/list', async (req, res) => {
    const [rows] = await db.query('SELECT satis_id, satis_kodu, toplam_tutar, odeme_yontemi, satis_tarihi FROM satislar ORDER BY satis_tarihi DESC');
    res.json(rows);
});

app.get('/api/rapor/detay/:id', async (req, res) => {
    const [rows] = await db.query('SELECT u.urun_adi, sd.adet, sd.toplam_fiyat, sd.seri_nolar FROM satis_detaylari sd LEFT JOIN urunler u ON sd.urun_id = u.urun_id WHERE sd.satis_id = ?', [req.params.id]);
    res.json(rows);
});

// Ürün Yönetimi
app.get('/api/urunler', async (req, res) => {
    const [rows] = await db.query('SELECT * FROM urunler ORDER BY urun_id DESC');
    res.json({ urunler: rows });
});
app.post('/api/urunler', async (req, res) => {
    const { urun_adi, barkod, satis_fiyati, stok_adedi } = req.body;
    await db.query('INSERT INTO urunler (urun_adi, barkod, satis_fiyati, stok_adedi) VALUES (?, ?, ?, ?)', [urun_adi, barkod, satis_fiyati, stok_adedi]);
    res.json({ success: true });
});
app.put('/api/urunler/:id', async (req, res) => {
    await db.query('UPDATE urunler SET urun_adi=?, barkod=?, satis_fiyati=?, stok_adedi=? WHERE urun_id=?', [req.body.urun_adi, req.body.barkod, req.body.satis_fiyati, req.body.stok_adedi, req.params.id]);
    res.json({ success: true });
});
app.delete('/api/urunler/:id', async (req, res) => {
    await db.query('DELETE FROM urunler WHERE urun_id = ?', [req.params.id]);
    res.json({ success: true });
});

// Gider Yönetimi
app.get('/api/giderler', async (req, res) => {
    const [rows] = await db.query('SELECT * FROM giderler ORDER BY tarih DESC LIMIT 50');
    res.json(rows);
});
app.post('/api/giderler', async (req, res) => {
    const { baslik, tutar, kategori } = req.body;
    await db.query('INSERT INTO giderler (baslik, tutar, kategori) VALUES (?, ?, ?)', [baslik, tutar, kategori || 'Genel']);
    res.json({ success: true });
});
app.delete('/api/giderler/:id', async (req, res) => {
    await db.query('DELETE FROM giderler WHERE gider_id = ?', [req.params.id]);
    res.json({ success: true });
});

// Otomatik Gider Kontrolü
app.get('/api/giderler/otomatik-kontrol', async (req, res) => {
    const connection = await db.getConnection();
    try {
        const buAy = new Date().toISOString().slice(0, 7);
        let eklenenler = [];
        const [sabitler] = await connection.query('SELECT * FROM sabit_giderler');

        for (const sabit of sabitler) {
            const baslikAra = `Otomatik: ${sabit.baslik}`;
            const [kontrol] = await connection.query(`SELECT * FROM giderler WHERE baslik = ? AND DATE_FORMAT(tarih, '%Y-%m') = ?`, [baslikAra, buAy]);
            if (kontrol.length === 0) {
                await connection.query('INSERT INTO giderler (baslik, tutar, kategori, tarih) VALUES (?, ?, ?, NOW())', [baslikAra, sabit.tutar, 'Sabit Gider']);
                eklenenler.push(sabit.baslik);
            }
        }
        res.json({ durum: 'ok', eklenenler });
    } catch (e) { res.status(500).json({ error: e.message }); } finally { connection.release(); }
});

app.post('/api/sabit-gider', async (req, res) => {
    const { baslik, tutar } = req.body;
    await db.query('INSERT INTO sabit_giderler (baslik, tutar, gun) VALUES (?, ?, 1)', [baslik, tutar]);
    res.json({ success: true });
});

// Kullanıcı Girişi
app.post('/api/giris', async (req, res) => {
    const { kadi, sifre } = req.body;
    const [rows] = await db.query('SELECT * FROM kullanicilar WHERE kullanici_adi = ? AND sifre = ?', [kadi, sifre]);
    if (rows.length > 0) res.json({ mesaj: 'Başarılı', kullanici: { id: rows[0].kullanici_id, ad: rows[0].ad_soyad } });
    else res.status(401).json({ hata: 'Hatalı bilgiler.' });
});
// ==========================================
// YENİ: KULLANICI KAYIT (SIGN UP) API'Sİ
// ==========================================
app.post('/api/kayit', async (req, res) => {
    const { ad_soyad, kadi, sifre } = req.body;

    try {
        // 1. Kullanıcı adı daha önce alınmış mı kontrol et
        const [varMi] = await db.query('SELECT * FROM kullanicilar WHERE kullanici_adi = ?', [kadi]);

        if (varMi.length > 0) {
            return res.status(400).json({ hata: 'Bu kullanıcı adı zaten kullanılıyor. Lütfen başka bir tane seçin.' });
        }

        // 2. Yeni kullanıcıyı veritabanına ekle
        await db.query(
            'INSERT INTO kullanicilar (ad_soyad, kullanici_adi, sifre) VALUES (?, ?, ?)',
            [ad_soyad, kadi, sifre]
        );

        res.json({ mesaj: 'Kayıt başarılı! Şimdi giriş yapabilirsiniz.' });
    } catch (error) {
        console.error("Kayıt Hatası:", error);
        res.status(500).json({ hata: 'Sunucu hatası oluştu.' });
    }
});
// ==========================================
// 🔧 TEKNİK SERVİS (TAMİR) MODÜLÜ
// ==========================================

app.get('/api/servis', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM teknik_servis ORDER BY durum ASC, giris_tarihi DESC');
        res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/servis', async (req, res) => {
    const { musteri_ad, telefon, cihaz_model, ariza_notu, cihaz_sifresi, tahmini_ucret } = req.body;
    try {
        await db.query(
            'INSERT INTO teknik_servis (musteri_ad, telefon, cihaz_model, ariza_notu, cihaz_sifresi, tahmini_ucret) VALUES (?, ?, ?, ?, ?, ?)',
            [musteri_ad, telefon, cihaz_model, ariza_notu, cihaz_sifresi, tahmini_ucret]
        );
        res.json({ success: true, message: 'Cihaz servise kabul edildi.' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/servis/:id', async (req, res) => {
    const { durum, teknisyen_notu, ucret } = req.body;
    const id = req.params.id;
    let sql = 'UPDATE teknik_servis SET durum = ?, teknisyen_notu = ?';
    let params = [durum, teknisyen_notu];

    if (durum === 'Teslim Edildi') {
        sql += ', cikis_tarihi = NOW()';
    }
    if (ucret) {
        sql += ', tahmini_ucret = ?';
        params.push(ucret);
    }

    sql += ' WHERE servis_id = ?';
    params.push(id);

    try {
        await db.query(sql, params);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/servis/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM teknik_servis WHERE servis_id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// ==========================================
// 📱 CİHAZ ALIM (TAKAS) MODÜLÜ
// ==========================================

app.get('/api/alimlar', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM cihaz_alimlar ORDER BY alim_tarihi DESC');
        res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/alim', async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { musteri_ad, tc_kimlik, telefon, cihaz_model, imei, alis_fiyati, kozmetik_durumu } = req.body;

        await connection.query(
            'INSERT INTO cihaz_alimlar (musteri_ad, tc_kimlik, telefon, cihaz_model, imei, alis_fiyati, kozmetik_durumu) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [musteri_ad, tc_kimlik, telefon, cihaz_model, imei, alis_fiyati, kozmetik_durumu]
        );

        const satisFiyatiTahmini = parseFloat(alis_fiyati) * 1.3;
        await connection.query(
            'INSERT INTO urunler (urun_adi, barkod, satis_fiyati, stok_adedi) VALUES (?, ?, ?, 1)',
            [`2.EL - ${cihaz_model} (${kozmetik_durumu})`, imei, satisFiyatiTahmini]
        );

        await connection.query(
            'INSERT INTO giderler (baslik, tutar, kategori, tarih) VALUES (?, ?, ?, NOW())',
            [`Cihaz Alımı: ${cihaz_model}`, alis_fiyati, 'Cihaz Alımı']
        );

        await connection.commit();
        res.json({ success: true, message: 'Cihaz alındı, stoğa eklendi ve kasadan düşüldü.' });

    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

app.listen(PORT, () => {
    console.log(`🚀 TeknoStock V1 Sunucusu Başlatıldı: http://localhost:${PORT}`);

    // İşletim sistemine göre tarayıcıyı otomatik açma kodu
    const url = `http://localhost:${PORT}/login.html`;
    const startCmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
    require('child_process').exec(`${startCmd} ${url}`);
});