/**
 * Grafik ringan tanpa dependensi (SVG + Tailwind). Server component.
 * Warna: brand (indigo), emerald, amber.
 */

export function BarList({
  data,
}: {
  data: { nama: string; jumlah: number }[];
}) {
  const max = Math.max(1, ...data.map((d) => d.jumlah));
  if (data.length === 0) return <Kosong />;
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.nama}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium text-navy-700">{d.nama}</span>
            <span className="tabular-nums font-semibold text-navy">
              {d.jumlah.toLocaleString("id-ID")}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-canvas">
            <div
              className="h-full rounded-full bg-brand-500"
              style={{ width: `${(d.jumlah / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function LineChart({
  data,
}: {
  data: { label: string; jumlah: number }[];
}) {
  const W = 400;
  const H = 160;
  const padX = 16;
  const padTop = 16;
  const padBottom = 8;
  const max = Math.max(1, ...data.map((d) => d.jumlah));
  const step = data.length > 1 ? (W - padX * 2) / (data.length - 1) : 0;
  const pts = data.map((d, i) => ({
    x: padX + i * step,
    y: padTop + (1 - d.jumlah / max) * (H - padTop - padBottom),
    ...d,
  }));
  const line = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `${padX},${H - padBottom} ${line} ${padX + (pts.length - 1) * step},${H - padBottom}`;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label="Tren mutasi 6 bulan">
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={padX}
            x2={W - padX}
            y1={padTop + f * (H - padTop - padBottom)}
            y2={padTop + f * (H - padTop - padBottom)}
            className="stroke-navy-100"
            strokeDasharray="4 4"
          />
        ))}
        <polygon points={area} className="fill-brand-500/10" />
        <polyline
          points={line}
          fill="none"
          className="stroke-brand-500"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {pts.map((p) => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r={5} className="fill-white stroke-brand-500" strokeWidth={3} />
            <title>{`${p.label}: ${p.jumlah}`}</title>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex justify-between px-1 text-xs text-slate-500">
        {data.map((d) => (
          <span key={d.label} className="text-center">
            <span className="block font-semibold tabular-nums text-navy-700">{d.jumlah}</span>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Donut({
  lakiLaki,
  perempuan,
}: {
  lakiLaki: number;
  perempuan: number;
}) {
  const total = lakiLaki + perempuan;
  const r = 52;
  const c = 2 * Math.PI * r;
  const lk = total ? (lakiLaki / total) * c : 0;
  const pr = total ? (perempuan / total) * c : 0;
  const persen = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-8">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" role="img" aria-label="Komposisi jenis kelamin">
          <circle cx="64" cy="64" r={r} fill="none" strokeWidth="16" className="stroke-canvas" />
          {total > 0 && (
            <>
              <circle
                cx="64" cy="64" r={r} fill="none" strokeWidth="16"
                className="stroke-brand-500"
                strokeDasharray={`${lk} ${c - lk}`}
              />
              <circle
                cx="64" cy="64" r={r} fill="none" strokeWidth="16"
                className="stroke-emerald-500"
                strokeDasharray={`${pr} ${c - pr}`}
                strokeDashoffset={-lk}
              />
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-navy">
            {total.toLocaleString("id-ID")}
          </span>
          <span className="text-xs text-slate-500">jiwa</span>
        </div>
      </div>
      <ul className="w-full space-y-3 text-sm">
        <Legend warna="bg-brand-500" label="Laki-laki" n={lakiLaki} p={persen(lakiLaki)} />
        <Legend warna="bg-emerald-500" label="Perempuan" n={perempuan} p={persen(perempuan)} />
      </ul>
    </div>
  );
}

function Legend({ warna, label, n, p }: { warna: string; label: string; n: number; p: number }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-navy-700">
        <span className={`h-3 w-3 rounded-full ${warna}`} />
        {label}
      </span>
      <span className="tabular-nums font-semibold text-navy">
        {n.toLocaleString("id-ID")} <span className="font-normal text-slate-500">({p}%)</span>
      </span>
    </li>
  );
}

function Kosong() {
  return <p className="py-6 text-center text-sm text-slate-500">Belum ada data.</p>;
}
