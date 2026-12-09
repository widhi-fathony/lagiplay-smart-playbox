# Tracking PLAYBOX Lagi.Play

Prototipe aplikasi pelacakan dan operasional **Smart Playbox Lagi.Play** dengan tampilan orisinal Lagi.Play (tema ungu `#201456` & biru `#2f8fd6`, layout mobile-first hingga desktop sidebar) yang dilengkapi seluruh fitur operasional terbaru.

## Struktur Folder
- `index.html` — Halaman utama aplikasi (Welcome screen, Unit, Peta & Rute, Logbook, QR Code, Ringkasan, serta Modal Tambah Unit)
- `css/style.css` — Stylesheet tampilan orisinal Lagi.Play + komponen tambahan (panel rute peta, tabel logbook, modal tambah unit)
- `js/data.js` — Data unit, waypoints rute, logbook transaksi awal, alur layanan, roadmap pilot, dan matriks risiko
- `js/app.js` — Logika pelacakan GPS real-time, routing jalur peta, pendaftaran device Playbox baru, tabel logbook dengan pencarian & export CSV, QR generator, dan simulasi bagi hasil
- `assets/logo.jpg` — Logo resmi Lagi.Play

## Fitur Utama
1. **Layar Awal & Identitas Orisinal Lagi.Play**: Gradien ungu-biru khas Lagi.Play dengan ilustrasi SVG Playbox dan tombol mulai.
2. **Pelacakan GPS Real-Time**: Pembaruan posisi unit ber-GPS secara langsung setiap 3 detik dengan indikator `Live` yang dapat dijeda/diaktifkan.
3. **Peta & Jalur Rute Interaktif**: Ketuk pin unit di peta (atau tombol *Rute & lokasi*) untuk menampilkan garis jalur rute dari Ruko Utama LagiPlay, jarak tempuh, estimasi waktu, dan langkah navigasi.
4. **Tambah Unit Playbox**: Tombol `+ Unit` di header untuk mendaftarkan perangkat baru (ID, nama, mitra, area, opsi GPS, baterai, dan koordinat peta).
5. **Logbook Terstruktur & Export CSV**: Tabel transaksi lengkap dengan ringkasan sesi/durasi/pendapatan, pencarian, filter unit & metode bayar, hapus transaksi, dan unduh CSV.
