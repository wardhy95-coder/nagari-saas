import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/index";
import { eq, and, isNull } from "drizzle-orm";
import { penduduk } from "@/db/schema";
import { withTenant } from "@/db/tenant";
import { requireAuth } from "@/lib/auth-session";
import { generatePendudukExcelBuffer } from "@/lib/exports/excel";
import { generatePendudukPdfBuffer } from "@/lib/exports/pdf";
import { logActivity } from "@/lib/auth-session";
import { PERMISSION } from "@/lib/rbac";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(PERMISSION.PENDUDUK_EXPORT_EXCEL);
    const tenantId = auth.tenantId;
    const actorRole = auth.role;
    const { format, data } = await req.json();

    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json({ error: "Data kosong" }, { status: 400 });
    }

    let buffer: Buffer;
    const ext = format === "pdf" ? "pdf" : "xlsx";
    const mime = format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    if (format === "pdf") {
      buffer = await generatePendudukPdfBuffer(data);
    } else {
      buffer = await generatePendudukExcelBuffer(data as any);
    }

    // Audit log EXPORT_EXCEL_PENDUDUK
    const headerStore = await headers();
    await logActivity({
      tenantId,
      userId: auth.pengguna.id,
      actorRole,
      eventType: "EXPORT_EXCEL_PENDUDUK" as any,
      targetTable: "penduduk",
      oldValues: null,
      newValues: {
        exportedCount: data.length,
        format,
        fileName: `penduduk_${tenantId}_${new Date().toISOString().slice(0, 10)}.${ext}`,
      },
      ipAddress: headerStore.get("x-forwarded-for") ?? null,
      userAgent: headerStore.get("user-agent") ?? null,
    });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename="penduduk_${tenantId}_${new Date().toISOString().slice(0, 10)}.${ext}"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}