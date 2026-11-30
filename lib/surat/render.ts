import { decryptPII } from "@/lib/crypto";
import { generateQrCodeDataUrl } from "@/lib/surat/qr";
import { generateSuratPdfWithHash } from "@/lib/surat/pdf";

/**
 * Snapshot surat yang disimpan saat disetujui. NIK TIDAK disimpan polos:
 * hanya nikEncrypted (AES-256-GCM) dan nikMasked. PDF dirender ulang dari snapshot ini,
 * dengan waktu tetap (tanggalDibuat) agar hash dokumen stabil.
 */
export type SuratSnapshot = {
  version: 2;
  tenantNama: string;
  jenisSuratNama: string;
  nomorSurat: string;
  tanggalTerbit: string;
  keperluan: string;
  pemohon: {
    nama: string;
    nikEncrypted: string;
    nikMasked: string;
    tempatLahir: string | null;
    tanggalLahir: string | null;
    jenisKelamin: string;
    agama: string | null;
    pekerjaan: string | null;
    statusPerkawinan: string | null;
    suku: string | null;
    alamat: string | null;
  };
  dataTambahan: unknown;
  label: { entitas: string; kepala: string; subWilayah: string };
  pejabat: { nama: string; jabatan: string; nip: string };
  qrToken: string;
  verifyBaseUrl: string;
  tanggalDibuat: string; // ISO
};

export async function renderSnapshotPdf(s: SuratSnapshot) {
  const nik = decryptPII(s.pemohon.nikEncrypted);
  const qrCodeDataUrl = await generateQrCodeDataUrl(s.qrToken, s.verifyBaseUrl);
  return await generateSuratPdfWithHash({
    tenantNama: s.tenantNama,
    tenantKabupaten: "",
    tenantKecamatan: "",
    tenantAlamat: "",
    labelEntitas: s.label.entitas,
    labelKepala: s.label.kepala,
    labelSubWilayah: s.label.subWilayah,
    namaSurat: s.jenisSuratNama,
    nomorSurat: s.nomorSurat,
    tanggalTerbit: s.tanggalTerbit,
    keperluan: s.keperluan,
    pemohonNama: s.pemohon.nama,
    pemohonNik: nik ?? "-",
    pemohonTtl: `${s.pemohon.tempatLahir ?? "-"}, ${s.pemohon.tanggalLahir ?? "-"}`,
    pemohonJenisKelamin: s.pemohon.jenisKelamin,
    pemohonAgama: s.pemohon.agama ?? "-",
    pemohonPekerjaan: s.pemohon.pekerjaan ?? "-",
    pemohonStatusKawin: s.pemohon.statusPerkawinan ?? "-",
    pemohonSuku: s.pemohon.suku,
    pemohonAlamat: s.pemohon.alamat ?? "-",
    pemohonSubWilayah: undefined,
    pejabatNama: s.pejabat.nama,
    pejabatJabatan: s.pejabat.jabatan,
    pejabatNip: s.pejabat.nip,
    qrCodeDataUrl,
    tanggalDibuat: new Date(s.tanggalDibuat),
  });
}
