import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { maskNik } from "@/lib/crypto";
import { logActivity } from "@/lib/auth-session";
import { headers } from "next/headers";

/**
 * Generate buffer PDF (.pdf) dari data penduduk.
 * Data masking (nik_masked) saja.
 */
export async function generatePendudukPdfBuffer(
  data: Array<{ nikMasked: string; namaLengkap: string; [key: string]: any }>
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([612, 792]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = page.getSize().width;
  const pageHeight = page.getSize().height;
  let y = pageHeight - 50;

  // Judul
  page.drawText("Laporan Data Penduduk", {
    x: 50,
    y,
    size: 18,
    font: boldFont,
    color: rgb(0.1, 0.3, 0.6),
  });
  y -= 40;

  // Header tabel
  const headers = ["NIK (Masked)", "Nama Lengkap", "Jenis Kelamin", "Status Hidup"];
  const colX = [50, 160, 320, 430];

  page.drawText(headers.join("   "), {
    x: 50,
    y,
    size: 10,
    font: boldFont,
    color: rgb(1, 1, 1),
  });
  // Garis header
  page.drawRectangle({
    x: 50,
    y: y - 5,
    width: pageWidth - 100,
    height: 2,
    color: rgb(0.1, 0.3, 0.6),
  });
  y -= 25;

  // Isi data
  for (const row of data) {
    const values = [
      row.nikMasked ?? "-",
      row.namaLengkap ?? "-",
      row.jenisKelamin ?? "-",
      row.statusHidup ?? "-",
    ];

    values.forEach((val, i) => {
      page.drawText(String(val), {
        x: colX[i],
        y,
        size: 10,
        font,
        color: rgb(0, 0, 0),
      });
    });

    y -= 20;
    if (y < 60) {
      pdfDoc.addPage();
      y = pageHeight - 50;
    }
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

/**
 * Wrapper ekspor PDF dengan audit log.
 */
export async function exportPendudukPdfWithAudit(args: {
  tenantId: string;
  actorRole: string;
  userId: string | null;
  data: Array<{ nikMasked: string; namaLengkap: string; [key: string]: any }>;
  fileName?: string;
}): Promise<{ buffer: Buffer; fileName: string }> {
  const headerStore = await headers();
  const fileName =
    args.fileName ?? `penduduk_${args.tenantId}_${new Date().toISOString().slice(0, 10)}.pdf`;

  const buffer = await generatePendudukPdfBuffer(args.data);

  await logActivity({
    tenantId: args.tenantId,
    userId: args.userId,
    actorRole: args.actorRole,
    eventType: "EXPORT_EXCEL_PENDUDUK" as any, // sama event untuk ekspor data
    targetTable: "penduduk",
    oldValues: null,
    newValues: { exportedCount: args.data.length, fileName, format: "pdf" },
    ipAddress: headerStore.get("x-forwarded-for") ?? null,
    userAgent: headerStore.get("user-agent") ?? null,
  });

  return { buffer, fileName };
}