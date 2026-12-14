const db = require('../db');

exports.girisYap = async (req, res) => {
    try {
        const { kadi, sifre } = req.body;

        // Veritabanına bağlan
        const connection = await db.getConnection();
        const [rows] = await connection.query(
            'SELECT * FROM kullanicilar WHERE kullanici_adi = ? AND sifre = ?',
            [kadi, sifre]
        );
        connection.release();

        if (rows.length > 0) {
            const user = rows[0];

            // BURASI ÇOK ÖNEMLİ:
            // Veritabanından gelen 'rol' sütununu olduğu gibi alıyoruz.
            // Eğer boş gelirse veya null ise mecburen güvenli olsun diye 'personel' sayıyoruz.
            let userRole = user.rol;
            if (!userRole || userRole.trim() === '') {
                userRole = 'personel';
            }

            console.log(`Giriş Yapan: ${user.kullanici_adi} | DB'den Okunan Rol: ${userRole}`);

            res.status(200).json({
                mesaj: 'Giriş başarılı',
                kullanici: {
                    id: user.kullanici_id,
                    ad: user.ad_soyad,
                    rol: userRole  // DB ne dediyse o!
                }
            });
        } else {
            res.status(401).json({ hata: 'Kullanıcı adı veya şifre hatalı!' });
        }

    } catch (error) {
        console.error("Login Hatası:", error);
        res.status(500).json({ hata: error.message });
    }
};