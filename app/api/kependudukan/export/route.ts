import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-session";
import { exportPendudukExcelWithAudit } from "@/lib/exports/excel";
import { exportPendudukPdfWithAudit } from "@/lib/exports/pdf";
import { encryptFileBuffer } from "@/lib/crypto";
import { PERMISSION } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(PERMISSION.PENDUDUK_EXPORT_EXCEL);
    const tenantId = auth.tenantId;
    const actorRole = auth.role;
    const { format, data, password } = await req.json();

    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json({ error: "Data kosong" }, { status: 400 });
    }

    if (!password || typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { error: "Password enkripsi wajib diisi (minimal 8 karakter)" },
        { status: 400 }
      );
    }

    const ext = format === "pdf" ? "pdf" : "xlsx";
    const fileName = `penduduk_${tenantId}_${new Date().toISOString().slice(0, 10)}.${ext}`;

    // Generate buffer (data masking NIK) + catat audit log EXPORT_EXCEL_PENDUDUK
    let buffer: Buffer;
    if (format === "pdf") {
      const result = await exportPendudukPdfWithAudit({
        tenantId,
        actorRole,
        userId: auth.pengguna.id,
        data: data as any,
        fileName,
      });
      buffer = result.buffer;
    } else {
      const result = await exportPendudukExcelWithAudit({
        tenantId,
        actorRole,
        userId: auth.pengguna.id,
        data: data as any,
        fileName,
      });
      buffer = result.buffer;
    }

    // Enkripsi berkas dengan AES-256-GCM (kunci difoorkan dari password)
    const encrypted = encryptFileBuffer(password, buffer);

    return new NextResponse(encrypted as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}.enc"`,
        "X-Export-Format": ext,
        "X-Export-Encrypted": "true",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}