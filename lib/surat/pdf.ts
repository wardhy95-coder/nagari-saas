import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { createHash } from "crypto";

/**
 * Hitung SHA-256 hash dari buffer PDF (untuk integritas dokumen)
 */
export function computeDocumentHash(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

/**
 * Buat PDF surat sederhana dengan pdf-lib.
 * Dirender dari data surat + data snapshot + QR code data URL.
 *
 * @param options - Data untuk render PDF
 * @returns Buffer PDF
 */
export async function generateSuratPdf(options: {
  tenantNama: string;
  tenantKabupaten: string;
  tenantKecamatan: string;
  tenantAlamat: string;
  labelEntitas: string;
  labelKepala: string;
  labelSubWilayah: string;
  namaSurat: string;
  nomorSurat: string;
  tanggalTerbit: string;
  keperluan: string;
  pemohonNama: string;
  pemohonNik: string;
  pemohonTtl: string;
  pemohonJenisKelamin: string;
  pemohonAgama: string;
  pemohonPekerjaan: string;
  pemohonStatusKawin: string;
  pemohonSuku?: string | null;
  pemohonAlamat: string;
  pemohonSubWilayah?: string | null;
  pejabatNama: string;
  pejabatJabatan: string;
  pejabatNip: string;
  qrCodeDataUrl: string;
  /** Waktu tetap untuk metadata PDF agar hasil render deterministik (hash stabil). */
  tanggalDibuat?: Date;
}): Promise<Buffer> {
  const {
    tenantNama,
    tenantKabupaten,
    tenantKecamatan,
    tenantAlamat,
    labelEntitas,
    labelKepala,
    labelSubWilayah,
    namaSurat,
    nomorSurat,
    tanggalTerbit,
    keperluan,
    pemohonNama,
    pemohonNik,
    pemohonTtl,
    pemohonJenisKelamin,
    pemohonAgama,
    pemohonPekerjaan,
    pemohonStatusKawin,
    pemohonSuku,
    pemohonAlamat,
    pemohonSubWilayah,
    pejabatNama,
    pejabatJabatan,
    pejabatNip,
    qrCodeDataUrl,
  } = options;

  const pdfDoc = await PDFDocument.create();
  if (options.tanggalDibuat) {
    pdfDoc.setCreationDate(options.tanggalDibuat);
    pdfDoc.setModificationDate(options.tanggalDibuat);
  }
  pdfDoc.setProducer("Nagari SaaS");
  pdfDoc.setCreator("Nagari SaaS");
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const marginX = 60;
  let y = height - 60;

  const writeLine = (text: string, size = 10, bold = false, yPos: number, x = marginX) => {
    page.drawText(text, {
      x,
      y: yPos,
      size,
      font: bold ? fontBold : font,
      color: rgb(0, 0, 0),
    });
  };

  // --- Kop Surat (baris kosong dilewati) ---
  if (tenantKabupaten) {
    writeLine(`PEMERINTAH KABUPATEN ${tenantKabupaten}`, 12, true, y);
    y -= 20;
  }
  if (tenantKecamatan) {
    writeLine(`KECAMATAN ${tenantKecamatan}`, 12, true, y);
    y -= 20;
  }
  writeLine(`${labelEntitas.toUpperCase()} ${tenantNama.toUpperCase()}`, 14, true, y);
  y -= 15;
  if (tenantAlamat) {
    writeLine(tenantAlamat, 10, false, y);
    y -= 15;
  }
  y -= 10;

  // Garis pemisah
  page.drawLine({
    start: { x: marginX, y },
    end: { x: width - marginX, y },
    thickness: 1,
    color: rgb(0, 0, 0),
  });
  y -= 30;

  // --- Judul Surat ---
  writeLine(`${namaSurat}`, 12, true, y, marginX + 100);
  y -= 15;
  writeLine(`Nomor: ${nomorSurat}`, 10, false, y, marginX + 100);
  y -= 30;

  // --- Isi Surat ---
  writeLine(
    `Yang bertanda tangan di bawah ini, ${labelKepala} ${tenantNama}, menerangkan bahwa:`,
    10,
    false,
    y
  );
  y -= 25;

  const dataRows: [string, string][] = [
    ["Nama", pemohonNama],
    ["NIK", pemohonNik],
    ["Tempat/Tgl Lahir", pemohonTtl],
    ["Jenis Kelamin", pemohonJenisKelamin],
    ["Agama", pemohonAgama],
    ["Pekerjaan", pemohonPekerjaan],
    ["Status Perkawinan", pemohonStatusKawin],
    ...(pemohonSuku ? [["Suku", pemohonSuku] as [string, string]] : []),
    ["Alamat", pemohonAlamat],
    ...(pemohonSubWilayah ? [[`${labelSubWilayah}`, pemohonSubWilayah] as [string, string]] : []),
  ];

  for (const [label, value] of dataRows) {
    writeLine(`${label} : ${value}`, 10, false, y);
    y -= 18;
  }

  y -= 10;
  writeLine(
    `Bahwa nama tersebut di atas benar berdomisili di ${labelEntitas} ${tenantNama}${pemohonSubWilayah ? `, ${labelSubWilayah} ${pemohonSubWilayah}` : ""}. Surat keterangan ini dipergunakan untuk: ${keperluan}.`,
    10,
    false,
    y
  );
  y -= 40;

  // --- QR Code (kiri) & Tanda Tangan (kanan) ---
  const qrBase64 = qrCodeDataUrl.split(",")[1] ?? "";
  const qrImage = await pdfDoc.embedPng(Buffer.from(qrBase64, "base64"));
  const qrSize = 90;
  page.drawImage(qrImage, { x: marginX, y: y - qrSize + 10, width: qrSize, height: qrSize });
  writeLine("Pindai untuk verifikasi", 8, false, y - qrSize, marginX);

  const sigX = width - marginX - 200;
  writeLine(`${tenantNama}, ${tanggalTerbit}`, 10, false, y, sigX);
  y -= 16;
  writeLine(`${pejabatJabatan} ${tenantNama}`, 10, false, y, sigX);
  y -= 60;
  writeLine(pejabatNama, 10, true, y, sigX);
  if (pejabatNip && pejabatNip !== "-") {
    y -= 12;
    writeLine(`NIP. ${pejabatNip}`, 10, false, y, sigX);
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

/**
 * Wrapper: generate PDF, compute hash, return both.
 */
export async function generateSuratPdfWithHash(options: {
  tenantNama: string;
  tenantKabupaten: string;
  tenantKecamatan: string;
  tenantAlamat: string;
  labelEntitas: string;
  labelKepala: string;
  labelSubWilayah: string;
  namaSurat: string;
  nomorSurat: string;
  tanggalTerbit: string;
  keperluan: string;
  pemohonNama: string;
  pemohonNik: string;
  pemohonTtl: string;
  pemohonJenisKelamin: string;
  pemohonAgama: string;
  pemohonPekerjaan: string;
  pemohonStatusKawin: string;
  pemohonSuku?: string | null;
  pemohonAlamat: string;
  pemohonSubWilayah?: string | null;
  pejabatNama: string;
  pejabatJabatan: string;
  pejabatNip: string;
  qrCodeDataUrl: string;
  tanggalDibuat?: Date;
}): Promise<{ buffer: Buffer; documentHash: string }> {
  const buffer = await generateSuratPdf(options);
  const documentHash = computeDocumentHash(buffer);
  return { buffer, documentHash };
}