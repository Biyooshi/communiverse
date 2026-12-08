# Communiverse Intelligence — Demo v1

Demo dashboard **Communiverse Intelligence** untuk komunitas KULA by Mekari (laporan Oktober 2026). Versi statis, hanya-baca.

- **Tampilan Client** (terbuka untuk siapa saja dengan link): angka agregat, grafik, dan event. Nama dan kontak member dianonimkan di server sebelum dibekukan.
- **Tampilan Admin** (klik *Admin login*, butuh kata sandi): data lengkap dengan nama member. Datanya tersimpan di `api/admin.bin`, terenkripsi AES-256-GCM dengan kunci dari kata sandi (PBKDF2-SHA256, 600.000 iterasi). Tanpa kata sandi, file itu tidak bisa dibaca. Dekripsi terjadi di browser pengguna; menutup tab = keluar.
- **Kelola event bisa dicoba langsung** (tambah event + checklist, import pendaftar CSV, approve/decline, background check, kontributor +20 poin). Karena GitHub Pages tidak punya server, semua yang dibuat di demo **hanya tersimpan di browser yang dipakai** (localStorage), tidak terkirim ke mana pun dan tidak terlihat orang lain. Membuat/mengubah butuh *Masuk Admin*; tampilan Client hanya bisa approve/decline.
- Perubahan lain (Action Center, akun, import member) dinonaktifkan.

Lihat demo: https://biyooshi.github.io/communiverse/
