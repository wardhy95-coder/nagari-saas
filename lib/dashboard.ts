import { and, count, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import {
  keluarga,
  penduduk,
  mutasiPenduduk,
  suratKeluar,
  subWilayah,
  logAktivitas,
} from "@/db/schema";
import { withTenant } from "@/db/tenant";

export type DashboardData = {
  totalPenduduk: number;
  totalKeluarga: number;
  mutasiBulanIni: number;
  suratMenunggu: number;
  gender: { lakiLaki: number; perempuan: number };
  perWilayah: { nama: string; jumlah: number }[];
  trenMutasi: { label: string; jumlah: number }[];
  aktivitas: { eventType: string; actorRole: string; createdAt: Date }[];
};

const BULAN = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

/** 6 bulan terakhir (termasuk bulan ini), format kunci "YYYY-MM". */
function enamBulan(now = new Date()) {
  const out: { key: string; label: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    out.push({ key, label: BULAN[d.getMonth()] });
  }
  return out;
}

/** Semua query dijalankan dalam withTenant() agar RLS berlaku. */
export async function getDashboardData(tenantId: string): Promise<DashboardData> {
  const bulan = enamBulan();
  const awalRentang = `${bulan[0].key}-01`;
  const bulanIni = bulan[bulan.length - 1].key;

  return await withTenant(tenantId, async (tx) => {
    const pendudukAktif = and(
      eq(penduduk.tenantId, tenantId),
      isNull(penduduk.deletedAt),
      eq(penduduk.statusHidup, "HIDUP")
    );

    const [total] = await tx.select({ n: count() }).from(penduduk).where(pendudukAktif);

    const [kk] = await tx
      .select({ n: count() })
      .from(keluarga)
      .where(and(eq(keluarga.tenantId, tenantId), isNull(keluarga.deletedAt)));

    const [surat] = await tx
      .select({ n: count() })
      .from(suratKeluar)
      .where(
        and(
          eq(suratKeluar.tenantId, tenantId),
          isNull(suratKeluar.deletedAt),
          inArray(suratKeluar.status, ["MENUNGGU_PERIKSA", "MENUNGGU_TTD"])
        )
      );

    const genderRows = await tx
      .select({ jk: penduduk.jenisKelamin, n: count() })
      .from(penduduk)
      .where(pendudukAktif)
      .groupBy(penduduk.jenisKelamin);

    const wilayahRows = await tx
      .select({ nama: subWilayah.nama, n: count() })
      .from(penduduk)
      .leftJoin(subWilayah, eq(penduduk.subWilayahId, subWilayah.id))
      .where(pendudukAktif)
      .groupBy(subWilayah.nama)
      .orderBy(desc(count()))
      .limit(8);

    const mutasiRows = await tx
      .select({
        bulan: sql<string>`substring(${mutasiPenduduk.tanggalMutasi} from 1 for 7)`,
        n: count(),
      })
      .from(mutasiPenduduk)
      .where(
        and(
          eq(mutasiPenduduk.tenantId, tenantId),
          gte(mutasiPenduduk.tanggalMutasi, awalRentang)
        )
      )
      .groupBy(sql`substring(${mutasiPenduduk.tanggalMutasi} from 1 for 7)`);

    const logRows = await tx
      .select({
        eventType: logAktivitas.eventType,
        actorRole: logAktivitas.actorRole,
        createdAt: logAktivitas.createdAt,
      })
      .from(logAktivitas)
      .where(eq(logAktivitas.tenantId, tenantId))
      .orderBy(desc(logAktivitas.createdAt))
      .limit(6);

    const perBulan = new Map(mutasiRows.map((r) => [r.bulan, Number(r.n)]));

    return {
      totalPenduduk: Number(total?.n ?? 0),
      totalKeluarga: Number(kk?.n ?? 0),
      mutasiBulanIni: perBulan.get(bulanIni) ?? 0,
      suratMenunggu: Number(surat?.n ?? 0),
      gender: {
        lakiLaki: Number(genderRows.find((r) => r.jk === "LAKI_LAKI")?.n ?? 0),
        perempuan: Number(genderRows.find((r) => r.jk === "PEREMPUAN")?.n ?? 0),
      },
      perWilayah: wilayahRows.map((r) => ({
        nama: r.nama ?? "Belum ada wilayah",
        jumlah: Number(r.n),
      })),
      trenMutasi: bulan.map((b) => ({
        label: b.label,
        jumlah: perBulan.get(b.key) ?? 0,
      })),
      aktivitas: logRows.map((r) => ({
        eventType: r.eventType as string,
        actorRole: r.actorRole,
        createdAt: r.createdAt,
      })),
    };
  });
}
