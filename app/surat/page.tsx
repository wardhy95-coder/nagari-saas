import Link from "next/link";
import { headers } from "next/headers";
import { FilePlus, Search, ArrowRight, Download } from "lucide-react";
import { getSuratList, getSuratFilterOptions } from "./actions";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Draft", cls: "bg-navy-100 text-navy-700" },
  MENUNGGU_PERIKSA: { label: "Menunggu Periksa", cls: "bg-brand-50 text-brand-600" },
  MENUNGGU_TTD: { label: "Menunggu TTD", cls: "bg-amber-50 text-amber-700" },
  SELESAI: { label: "Selesai", cls: "bg-emerald-50 text-emerald-700" },
  DITOLAK: { label: "Ditolak", cls: "bg-red-50 text-red-700" },
};

const uuidRe = /^[0-9a-f-]{36}$/i;

type SP = { jenis?: string; status?: string; page?: string };

export default async function SuratListPage({
  searchParams,
}: {
  searchParams: Promise<SP> | SP;
}) {
  const headerStore = await headers();
  const tenantId = headerStore.get("x-tenant-id");

  if (!tenantId) {
    return (
      <div className="card-soft p-8 text-slate-600">
        <h2 className="mb-2 text-lg font-bold text-navy">Nagari tidak terdeteksi</h2>
        <p className="text-sm">
          Akses melalui subdomain nagari, contoh{" "}
          <code className="font-mono text-slate-500">nagari-ujicoba.localhost:3000</code>.
        </p>
      </div>
    );
  }

  const sp = await searchParams;
  const options = await getSuratFilterOptions(tenantId);
  const jenis = sp.jenis && uuidRe.test(sp.jenis) ? sp.jenis : undefined;
  const status = sp.status && sp.status in STATUS ? sp.status : undefined;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 20;

  const { data, total } = await getSuratList(tenantId, {
    page,
    pageSize,
    jenisSuratId: jenis,
    status,
  });

  const qs = (p: number) => {
    const u = new URLSearchParams();
    if (jenis) u.set("jenis", jenis);
    if (status) u.set("status", status);
    u.set("page", String(p));
    return `/surat?${u.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-slate-600">
          Penerbitan surat resmi dengan penomoran otomatis dan QR verifikasi.
        </p>
        <Link href="/surat/buat" className="btn-primary gap-2">
          <FilePlus className="h-4 w-4" /> Buat Surat
        </Link>
      </div>

      <form method="get" className="card-soft grid gap-4 p-5 md:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="jenis" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Jenis surat
          </label>
          <select id="jenis" name="jenis" defaultValue={jenis ?? ""} className="input-soft">
            <option value="">Semua</option>
            {options.jenisSurat.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nama} ({j.kodeKlasifikasi})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Status
          </label>
          <select id="status" name="status" defaultValue={status ?? ""} className="input-soft">
            <option value="">Semua</option>
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full gap-2 md:w-auto">
            <Search className="h-4 w-4" /> Terapkan
          </button>
        </div>
      </form>

      <div className="card-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Nomor</th>
                <th className="px-4 py-3 font-semibold">Tanggal</th>
                <th className="px-4 py-3 font-semibold">Jenis</th>
                <th className="px-4 py-3 font-semibold">Pemohon</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    Belum ada surat.
                  </td>
                </tr>
              ) : (
                data.map((s) => {
                  const st = STATUS[s.status] ?? STATUS.DRAFT;
                  return (
                    <tr key={s.id} className="hover:bg-canvas/60">
                      <td className="whitespace-nowrap px-6 py-3 font-mono text-xs tabular-nums text-navy-700">
                        {s.nomorSurat}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-600">{s.tanggalSurat}</td>
                      <td className="px-4 py-3 text-navy-700">{s.jenisSurat?.nama || "-"}</td>
                      <td className="px-4 py-3 font-semibold text-navy">{s.penduduk?.namaLengkap || "-"}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex justify-end gap-4">
                          <Link
                            href={`/surat/${s.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-brand-500 hover:text-brand-600"
                          >
                            Detail <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          {s.status === "SELESAI" && (
                            <a
                              href={`/api/surat/${s.id}/pdf`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-navy"
                            >
                              <Download className="h-3.5 w-3.5" /> PDF
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {total > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <p>
            Menampilkan {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)} dari {total} data
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={qs(page - 1)} className="btn-ghost">Sebelumnya</Link>
            ) : (
              <span className="btn-ghost pointer-events-none opacity-50">Sebelumnya</span>
            )}
            {page * pageSize < total ? (
              <Link href={qs(page + 1)} className="btn-ghost">Berikutnya</Link>
            ) : (
              <span className="btn-ghost pointer-events-none opacity-50">Berikutnya</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
