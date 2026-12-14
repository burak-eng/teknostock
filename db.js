const mysql = require('mysql2');

// Veritabanı bağlantı ayarları
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',         // MySQL kullanıcı adın (Genelde root'tur)
    password: '',         // MySQL şifren (Varsa buraya yaz, yoksa boş bırak)
    database: 'proje2',   // SENİN VERİTABANI ADIN
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = db.promise();