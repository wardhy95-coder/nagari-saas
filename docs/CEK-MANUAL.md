# Daftar cek manual

Semua perubahan di bawah sudah di-push ke `main`, tetapi belum dijalankan atau di-typecheck
(lingkungan pembuat tidak punya `node_modules`). Urutan uji disusun dari yang paling mendasar.

## 0. Persiapan (wajib, sekali)

- [ ] `git pull origin main`, lalu `npm install --legacy-peer-deps`.
- [ ] `npx tsc --noEmit` dan `npm run build`: catat semua error tipe dan kirim ke pembuat.
- [ ] Jalankan migrasi 003 (kolom auth + nilai enum log; aman diulang, JANGAN `db:push`):
  ```bash
  psql "$DATABASE_URL" -f db/migrations/003_auth_kolom_dan_enum_log.sql
  ```
- [ ] Restart: `pkill -f next-server; pkill -f "next dev"; npm run dev`.

## 1. Landing dan login

- [ ] `/`: hanya satu tombol "Masuk Pengawas" (kanan atas) dan satu "Masuk Staf / Wali Nagari" + satu "Verifikasi Surat (QR)".
- [ ] Kata "tenant" tidak muncul lagi; link "Daftar" di `/login` sudah hilang.
- [ ] Login superadmin (`superadmin@local.test`) masuk ke `/superadmin`.

## 2. Dashboard pengawas (`/superadmin`)

- [ ] Kartu ringkasan dan tabel nagari tampil; "Platform Nasional" tidak ikut terhitung.
- [ ] Logout, lalu buka `/superadmin`: harus dilempar ke `/login`.
- [ ] `/superadmin/pengguna`: tambah pengguna baru, lalu login dengan akun itu.
- [ ] Reset sandi pada `operator@ujicoba.id`, lalu login (memperbaiki 4 akun uji lama).
- [ ] Nonaktifkan pengguna: sesinya terputus; akun sendiri tidak bisa dinonaktifkan.
- [ ] `/superadmin/nagari`: tambah nagari uji; cek jenis surat bawaan terisi dan `<slug>.localhost:3000` dikenali.
      Jika Redis tidak terjangkau, pesan peringatan harus muncul.
- [ ] Nonaktifkan nagari uji: subdomainnya tidak lagi dikenali.
- [ ] `/superadmin/audit`: filter nagari dan jenis aktivitas bekerja; aksi di atas muncul sebagai "Ubah profil/pengguna".

## 3. Dashboard nagari (`/kependudukan`)

- [ ] Angka kartu cocok dengan data (penduduk hidup, KK, mutasi bulan ini, surat menunggu).
- [ ] Tiga grafik tampil (juga saat data kosong); aktivitas terkini terisi.
- [ ] Sidebar: nama nagari dan peran sesuai akun; tombol Keluar benar-benar mengakhiri sesi.
- [ ] Tanpa login, `/kependudukan` dan `/surat` mengarah ke `/login`.

## 4. Wilayah (`/kependudukan/wilayah`)

- [ ] Tambah jorong, RW, RT; nama/nomor kembar ditolak dengan pesan jelas.
- [ ] Hapus wilayah kosong berhasil (wali nagari); yang masih berisi ditolak.
- [ ] Wilayah baru muncul di formulir dan filter penduduk.
- [ ] Ubah nama jorong, nomor RW, dan nomor RT (ikon pensil); duplikat ditolak.

## 5. Surat (alur persetujuan dan PDF)

- [ ] Buat surat (sebelumnya gagal karena enum), lalu di halaman detail: Ajukan, Tandai Diperiksa, Setujui & Terbitkan.
- [ ] Tolak (isi alasan), lalu Kembalikan ke Draft.
- [ ] Peran operator tidak melihat tombol periksa/setujui/tolak.
- [ ] Unduh PDF: QR tampil, NIK utuh, header `X-Document-Hash-Match: true`.
- [ ] Cek `dataSnapshot` di DB: tidak ada NIK polos (hanya `nikEncrypted` dan `nikMasked`).
- [ ] Audit log mencatat `DECRYPT_NIK` dan `PRINT_PDF` pada tiap unduhan.
- [ ] Verifikasi QR (`/verify/<token>`) memberi hasil valid untuk surat selesai.

## 6. Profil (`/kependudukan/profil`)

- [ ] Ubah nama: tersimpan, sidebar dan tabel pengguna ikut berubah.
- [ ] Ganti kata sandi: login ulang dengan sandi baru; perangkat lain keluar.

## 7. Restyle halaman data dan verifikasi

- [ ] `/kependudukan/penduduk` dan `/kependudukan/mutasi`: tampilan baru, data dan tombol tambah masih berfungsi.
- [ ] Penduduk: hanya satu tombol "Tambah Penduduk"; halaman 2 tidak kosong (butuh >20 data); mencari NIK utuh menemukan orangnya.
- [ ] Penduduk berstatus Meninggal/Pindah: tombol perisai ("Kembalikan status hidup") sekarang benar-benar mengembalikan ke HIDUP (wali nagari saja) dan tercatat di log audit.
- [ ] `/surat`: filter jenis/status dan tombol Sebelumnya/Berikutnya benar-benar memfilter; tautan PDF muncul untuk surat Selesai.
- [ ] `/surat/buat`: pilih jenis, cari pemohon, isi keperluan, Buat Surat, lalu otomatis pindah ke halaman detail surat.
- [ ] `/verify`: tempel token atau tautan, lalu masuk ke hasil. Token tidak valid menampilkan pesan, bukan error.
- [ ] `/verify/<token>` (publik, tanpa login): hanya nomor, tanggal, status, dan hash. Tidak ada nama atau NIK pemohon.

## Catatan yang masih terbuka

- Database kosong: `scripts/init-db.sql` kini memuat kolom auth dan enum terbaru (tidak otomatis dijalankan docker-compose; jalankan manual dengan psql, lalu migrasi 001-003 TIDAK perlu diulang). Belum diuji pada database kosong.
- Ubah nama wilayah belum ada.
- Memuat cache Redis `tenant:slug:<slug>` di luar fitur Kelola Nagari masih manual.

## 8. Jalur login & tautan nagari
- [ ] Beranda: "Masuk Pengawas" -> /login?sebagai=pengawas (judul "Masuk Pengawas")
- [ ] Beranda: "Masuk Staf / Wali Nagari" -> /login?sebagai=staf (judul "Masuk Staf Nagari")
- [ ] Akun pengawas di jalur staf -> ditolak + pesan; akun staf di jalur pengawas -> ditolak + pesan
- [ ] Login pengawas berhasil -> /superadmin; staf -> /kependudukan
- [ ] Daftar "Pilih Nagari Aktif" dari DB (tanpa nagari platform/nonaktif)
- [ ] Di Codespaces: klik nagari -> /login?sebagai=staf&nagari=<slug>, lalu /kependudukan jalan (cookie dev_tenant)
- [ ] Login dari URL https://*.app.github.dev tidak kena error origin

## 9. Filter Kelola Pengguna
- [ ] Filter berantai Provinsi -> Kab/Kota -> Kecamatan -> Nagari (pilihan anak menyempit)
- [ ] Filter Peran dan cari nama/email bekerja; Reset mengosongkan
- [ ] Jumlah total tampil; pagination 20/halaman (Sebelumnya/Berikutnya)
- [ ] Nagari tanpa kecamatan tetap tampil saat tanpa filter wilayah

## 10. Wilayah nagari (provinsi/kab-kota/kecamatan)
- [ ] /superadmin/nagari: "Tambah Wilayah" menambah provinsi, kab/kota (pilih provinsi), kecamatan (pilih kab/kota); kode salah digit ditolak
- [ ] Form Tambah Nagari: dropdown Provinsi -> Kab/Kota -> Kecamatan berantai (opsional)
- [ ] Tabel nagari menampilkan kolom Wilayah ("Belum diisi" jika kosong)
- [ ] Tombol "Wilayah" per nagari: ubah kecamatan, tersimpan
- [ ] Filter wilayah di Kelola Pengguna ikut terisi setelah wilayah nagari diisi
