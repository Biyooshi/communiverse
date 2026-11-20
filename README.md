# Communiverse Intelligence — Demo v1

Demo dashboard **Communiverse Intelligence** untuk komunitas KULA by Mekari (laporan Oktober 2026). Versi statis, hanya-baca.

- **Tampilan Client** (terbuka untuk siapa saja dengan link): angka agregat, grafik, dan event. Nama dan kontak member dianonimkan di server sebelum dibekukan.
- **Tampilan Admin** (klik *Masuk Admin*, butuh kata sandi): data lengkap dengan nama member. Datanya tersimpan di `api/admin.bin`, terenkripsi AES-256-GCM dengan kunci dari kata sandi (PBKDF2-SHA256, 600.000 iterasi). Tanpa kata sandi, file itu tidak bisa dibaca. Dekripsi terjadi di browser pengguna; menutup tab = keluar.
- Semua perubahan (Action Center, akun, import) dinonaktifkan.

Lihat demo: https://biyooshi.github.io/communiverse/
