# TeknoStock – Teknoloji Mağazası Stok ve Satış Yazılımı

Teknoloji mağazaları, telefoncular ve bilgisayarcılar için stok takibi, seri no / IMEI yönetimi, satış (POS), teknik servis, cihaz alımı, gider ve raporlama işlemlerini yöneten web uygulaması.

## Özellikler
- **Stok yönetimi:** Ürün, kategori, tedarikçi ve stok hareketleri
- **Satış (POS):** Çoklu ödeme, kampanya ve kasa işlemleri
- **Teknik servis:** Arıza kaydı ve durum takibi
- **Cihaz alımı ve giderler:** Alım kayıtları, sabit ve değişken giderler
- **Raporlama paneli:** Satış ve kâr raporları
- **Kullanıcı rolleri:** Yönetici ve personel girişi

## Teknolojiler
Node.js · Express · MySQL (mysql2) · REST API · HTML/CSS/JavaScript

## Kurulum
1. `npm install`
2. MySQL'de `proje2` adlı bir veritabanı oluşturun ve `proje2.sql` dosyasını içe aktarın.
3. Gerekirse `db.js` içindeki bağlantı bilgilerini düzenleyin.
4. `node server.js` komutunu çalıştırın, ardından http://localhost:3001 adresini açın.

Demo giriş: `admin` / `1234` (örnek veri)