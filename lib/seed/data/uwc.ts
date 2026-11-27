/**
 * DATA UJI COBA (UWC) - Seed Master Tahap 1
 * Semua data di sini adalah data palsu untuk pengujian end-to-end.
 * Tidak ada NIK/KK plaintext yang disimpan di sini; enkripsi dilakukan di master.ts.
 */

export const UWC_PROVINSI = {
  kodeProvinsi: "99",
  nama: "Provinsi Uji Coba",
};

export const UWC_KABUPATEN = {
  kodeKabupatenKota: "9901",
  nama: "Kabupaten Uji Coba",
};

export const UWC_KECAMATAN = {
  kodeKecamatan: "990101",
  nama: "Kecamatan Uji Coba",
};

export const UWC_TENANT = {
  kodeKemendagri: "9901012001",
  jenisEntitas: "NAGARI",
  nama: "Nagari Uji Coba",
  slugSubdomain: "nagari-ujicoba",
  customLabels: {
    entitas: "Nagari",
    kepala: "Wali Nagari",
    sekretaris: "Sekretaris Nagari",
    sub_wilayah: "Jorong",
    kepala_sub_wilayah: "Wali Jorong",
    atribut_lokal: "Suku",
  },
  metodeTtdDefault: "MANUAL_BASAH",
  konfigurasiTtd: {},
  statusAktif: true,
};

export const UWC_JORONG = [
  { nama: "Jorong Uji Coba 1", kode: "JORONG-1", jenis: "JORONG" },
  { nama: "Jorong Uji Coba 2", kode: "JORONG-2", jenis: "JORONG" },
  { nama: "Jorong Uji Coba 3", kode: "JORONG-3", jenis: "JORONG" },
];

export const UWC_PERAN = [
  {
    nama: "Wali Nagari",
    kode: "WALI_NAGARI",
    jenis: "WALI_NAGARI",
    deskripsi: "Kepala Pemerintahan Nagari",
  },
  {
    nama: "Sekretaris Nagari",
    kode: "SEKRETARIS",
    jenis: "SEKRETARIS",
    deskripsi: "Sekretaris Pemerintahan Nagari",
  },
  {
    nama: "Kepala Urusan",
    kode: "KAUR",
    jenis: "KAUR",
    deskripsi: "Kepala Urusan Perangkat Desa",
  },
  {
    nama: "Wali Jorong",
    kode: "KEPALA_JORONG",
    jenis: "KEPALA_JORONG",
    deskripsi: "Kepala Jorong",
  },
  {
    nama: "Operator",
    kode: "OPERATOR",
    jenis: "OPERATOR",
    deskripsi: "Operator Input Data",
  },
];

export const UWC_PENGUNGGAH = [
  {
    email: "wali.nagari@ujicoba.id",
    password: "rahasia123",
    namaLengkap: "Wali Nagari Uji Coba",
    peranKode: "WALI_NAGARI",
  },
  {
    email: "sekretaris@ujicoba.id",
    password: "rahasia123",
    namaLengkap: "Sekretaris Nagari Uji Coba",
    peranKode: "SEKRETARIS",
  },
  {
    email: "operator@ujicoba.id",
    password: "rahasia123",
    namaLengkap: "Operator Uji Coba",
    peranKode: "OPERATOR",
  },
  {
    email: "wali.jorong@ujicoba.id",
    password: "rahasia123",
    namaLengkap: "Wali Jorong Uji Coba",
    peranKode: "KEPALA_JORONG",
  },
];

export const UWC_KELOMPOK_KELUARGA = [
  {
    noKk: "9901012001000101",
    alamat: "Jorong Uji Coba 1, Nagari Uji Coba",
    subWilayahNama: "Jorong Uji Coba 1",
    anggota: [
      {
        nik: "9901012001000001",
        namaLengkap: "Bapak Chaniago Uji Coba",
        jenisKelamin: "LAKI_LAKI",
        tempatLahir: "Nagari Uji Coba",
        tanggalLahir: "1975-03-15",
        agama: "ISLAM",
        pendidikan: "SMA",
        pekerjaan: "Petani",
        statusPerkawinan: "KAWIN",
        hubunganKeluarga: "KEPALA_KELUARGA",
        suku: "Chaniago",
      },
      {
        nik: "9901012001000002",
        namaLengkap: "Ibu Koto Uji Coba",
        jenisKelamin: "PEREMPUAN",
        tempatLahir: "Nagari Uji Coba",
        tanggalLahir: "1980-07-22",
        agama: "ISLAM",
        pendidikan: "SMP",
        pekerjaan: "Ibu Rumah Tangga",
        statusPerkawinan: "KAWIN",
        hubunganKeluarga: "ISTRI_SUAMI",
        suku: "Koto",
      },
      {
        nik: "9901012001000003",
        namaLengkap: "Anak Piliang Uji Coba",
        jenisKelamin: "LAKI_LAKI",
        tempatLahir: "Nagari Uji Coba",
        tanggalLahir: "2005-11-10",
        agama: "ISLAM",
        pendidikan: "SLTA",
        pekerjaan: "Pelajar",
        statusPerkawinan: "BELUM_KAWIN",
        hubunganKeluarga: "ANAK",
        suku: "Piliang",
      },
    ],
  },
  {
    noKk: "9901012001000102",
    alamat: "Jorong Uji Coba 2, Nagari Uji Coba",
    subWilayahNama: "Jorong Uji Coba 2",
    anggota: [
      {
        nik: "9901012001000004",
        namaLengkap: "Bapak Melayu Uji Coba",
        jenisKelamin: "LAKI_LAKI",
        tempatLahir: "Nagari Uji Coba",
        tanggalLahir: "1978-01-30",
        agama: "ISLAM",
        pendidikan: "S1",
        pekerjaan: "Guru",
        statusPerkawinan: "KAWIN",
        hubunganKeluarga: "KEPALA_KELUARGA",
        suku: "Melayu",
      },
      {
        nik: "9901012001000005",
        namaLengkap: "Ibu Chaniago Uji Coba",
        jenisKelamin: "PEREMPUAN",
        tempatLahir: "Nagari Uji Coba",
        tanggalLahir: "1982-09-12",
        agama: "ISLAM",
        pendidikan: "S1",
        pekerjaan: "PNS",
        statusPerkawinan: "KAWIN",
        hubunganKeluarga: "ISTRI_SUAMI",
        suku: "Chaniago",
      },
    ],
  },
  {
    noKk: "9901012001000103",
    alamat: "Jorong Uji Coba 3, Nagari Uji Coba",
    subWilayahNama: "Jorong Uji Coba 3",
    anggota: [
      {
        nik: "9901012001000006",
        namaLengkap: "Bapak Koto Uji Coba",
        jenisKelamin: "LAKI_LAKI",
        tempatLahir: "Nagari Uji Coba",
        tanggalLahir: "1990-05-05",
        agama: "ISLAM",
        pendidikan: "SMP",
        pekerjaan: "Wirausaha",
        statusPerkawinan: "BELUM_KAWIN",
        hubunganKeluarga: "KEPALA_KELUARGA",
        suku: "Koto",
      },
    ],
  },
];

export const UWC_JENIS_SURAT = [
  {
    kodeKlasifikasi: "470",
    nama: "Surat Keterangan Domisili",
    formatNomor: "470/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["lama_tinggal", "alamat_domisili_sekarang"],
  },
  {
    kodeKlasifikasi: "401",
    nama: "Surat Keterangan Tidak Mampu (SKTM)",
    formatNomor: "401/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["penghasilan_per_bulan", "jumlah_tanggungan", "tujuan_bantuan"],
  },
  {
    kodeKlasifikasi: "503",
    nama: "Surat Keterangan Usaha (SKU)",
    formatNomor: "503/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["nama_usaha", "jenis_usaha", "alamat_usaha", "tahun_mulai"],
  },
  {
    kodeKlasifikasi: "331",
    nama: "Surat Pengantar SKCK",
    formatNomor: "331/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["tujuan_skck"],
  },
  {
    kodeKlasifikasi: "474.1",
    nama: "Surat Keterangan Kelahiran",
    formatNomor: "474.1/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["nama_bayi", "jam_lahir", "tempat_persalinan", "anak_ke", "nik_ibu", "nik_ayah"],
  },
  {
    kodeKlasifikasi: "474.3",
    nama: "Surat Keterangan Kematian",
    formatNomor: "474.3/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["tanggal_meninggal", "jam_meninggal", "tempat_meninggal", "penyebab"],
  },
  {
    kodeKlasifikasi: "475",
    nama: "Surat Keterangan Pindah Datang / Keluar",
    formatNomor: "475/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["alamat_tujuan", "alasan_pindah", "daftar_pengikut"],
  },
  {
    kodeKlasifikasi: "474.2",
    nama: "Surat Pengantar Nikah (Model N1-N4)",
    formatNomor: "474.2/{{seq}}/{{kode_tenant}}/{{bulan_romawi}}/{{tahun}}",
    syaratDokumen: ["status_perkawinan_detail", "data_orang_tua", "suku_calon"],
  },
];