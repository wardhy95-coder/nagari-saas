# Nagari SaaS — Sistem Informasi & Digitalisasi Desa / Nagari

Aplikasi multi-tenant SaaS untuk digitalisasi desa/nagari (Sistem Informasi Desa / SID) berbasis **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Drizzle ORM**, **PostgreSQL**, dan **Better Auth**.

Dirancang secara bertahap mulai dari fondasi inti (**Tahap 1 — MVP**) hingga rencana pengembangan lanjutan (**Tahap 2–4**).

---

## 📋 Fitur & Status Pengembangan

### Tahap 1 — Minimum Viable Product (MVP / Sebagian Besar Terimplementasi)
- **Kependudukan**: Data keluarga, anggota keluarga, mutasi penduduk (kelahiran, kematian, pindah, datang), pencarian & filter, serta atribut lokal/budaya (Suku, Koto, Piliang, dll.).
- **Administrasi Surat**: Penerbitan surat, penomoran otomatis, pembuatan PDF (`pdf-lib`) dengan QR code verifikasi, serta arsip/riwayat surat. *(Catatan: template dinamis berbasis HTML/Handlebars, fallback template global lintas-tenant, dan sanitasi template belum terimplementasi penuh).*
- **Pengguna & Hak Akses**: RBAC dengan peran internal desa dan agregat B2G, serta pencatatan aktivitas (`log_aktivitas`).
- **Keamanan Data Pribadi (UU PDP)**: Enkripsi AES-256-GCM untuk NIK/No. KK, *blind index* HMAC-SHA256 untuk pencarian, *masking* tampilan UI (`130605******0001`), *soft delete* (`deleted_at`), dan penyaringan *payload* log.

### Tahap 2 — Layanan Publik & Layar Utama (Rencana / Belum Terimplementasi)
- Portal Warga (login mandiri, pengajuan surat online, pelacakan status)
- Pengaduan & Aspirasi Warga (termasuk data spasial/PostGIS)
- Konten publik (berita, pengumuman, Perdes, galeri) & antrean notifikasi WhatsApp
- PWA / *offline-first*

### Tahap 3 — Keuangan & Transparansi (Rencana / Belum Terimplementasi)
- APBDes (`NUMERIC(15,2)`), inventaris aset desa, dan bantuan sosial

### Tahap 4 — Ekosistem & Pembangunan (Rencana / Belum Terimplementasi)
- Monitoring proyek pembangunan, BUMDes, UMKM, dan dashboard analitik lanjutan

---

## 🏗️ Arsitektur Teknis

### Stack & Library Utama
| Layer | Teknologi / Library |
|-------|---------------------|
| Frontend & Backend | Next.js (App Router), React, TypeScript |
| Styling / UI | Tailwind CSS, shadcn/ui, Lucide React |
| ORM | Drizzle ORM |
| Database | PostgreSQL |
| Auth | Better Auth |
| Kripto | Node.js `crypto` (AES-256-GCM, HMAC-SHA256, bcrypt) |
| Dokumen & Ekspor | `pdf-lib`, `qrcode`, `xlsx` |
| Penyimpanan / Cache | Konfigurasi Cloudflare R2 & Upstash Redis (sesuai kebutuhan lingkungan) |

### Multi-Tenant & Isolasi
- Setiap desa/nagari dipisahkan berdasarkan `tenant_id` dan kebijakan **Row-Level Security (RLS)** di PostgreSQL.
- Middleware mendeteksi subdomain (misalnya `nagari-ujicoba.localhost:3000` atau `*.desa.id` sesuai konfigurasi) dan meneruskan konteks *tenant* ke *server/action*.
- Akses data *tenant* dibungkus helper `withTenant(...)` yang mengatur konteks *tenant* pada transaksi database.

### Skema Tabel Inti (Tahap 1)
- Wilayah & *tenant*: `provinsi`, `kabupaten_kota`, `kecamatan`, `tenant_desa`, `sub_wilayah`, `rw`, `rt`
- Kependudukan: `keluarga`, `penduduk`, `mutasi_penduduk`
- Surat: `jenis_surat`, `template_surat`, `counter_surat`, `surat_keluar`
- Akses & Audit: `peran`, `izin`, `pengguna`, `log_aktivitas` (`id` UUID, `oldValues`, `newValues`)
- Autentikasi: `user`, `session`, `account`, `verification`

---

## 📁 Struktur Direktori

```text
nagari-saas/
├── app/
│   ├── (kependudukan)/
│   ├── (surat)/
│   ├── superadmin/
│   ├── login/
│   ├── layout.tsx
│   └── page.tsx
├── components/
├── db/
│   ├── index.ts
│   ├── tenant.ts
│   ├── schema/
│   ├── migrations/
│   └── seed/
├── lib/
│   ├── auth.ts
│   ├── auth-session.ts
│   ├── rbac.ts
│   ├── crypto.ts
│   ├── superadmin-mode.ts
│   ├── surat/
│   ├── validations/
│   └── utils.ts
├── scripts/
│   ├── dev-start.sh
│   └── seed-superadmin.ts
├── middleware.ts
├── package.json
├── tsconfig.json
├── .env.example
└── README.md