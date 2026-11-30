import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/index";
import { pengguna, peran, tenantDesa } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth-session";
import { FormNama, FormSandi } from "@/components/kependudukan/FormProfil";

export const dynamic = "force-dynamic";

export default async function ProfilPage() {
  const session = await getCurrentSession();
  if (!session?.user) redirect("/login");

  const [info] = await db
    .select({
      nama: pengguna.namaLengkap,
      email: pengguna.email,
      peran: peran.nama,
      nagari: tenantDesa.nama,
    })
    .from(pengguna)
    .innerJoin(peran, eq(pengguna.peranId, peran.id))
    .innerJoin(tenantDesa, eq(pengguna.tenantId, tenantDesa.id))
    .where(eq(pengguna.authUserId, session.user.id))
    .limit(1);

  const nama = info?.nama ?? session.user.name ?? "";
  const inisial = nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0]?.toUpperCase())
    .join("");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="card-soft flex items-center gap-5 p-6">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-xl font-bold text-white shadow-soft">
          {inisial || "?"}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-navy">{nama}</h1>
          <p className="truncate text-sm text-slate-500">{info?.email ?? session.user.email}</p>
          <p className="mt-1 text-sm text-slate-600">
            {info?.peran ?? "-"} &middot; {info?.nagari ?? "-"}
          </p>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card-soft p-6">
          <h2 className="mb-4 text-lg font-bold text-navy">Data Diri</h2>
          <FormNama nama={nama} />
        </section>
        <section className="card-soft p-6">
          <h2 className="mb-4 text-lg font-bold text-navy">Keamanan</h2>
          <FormSandi />
        </section>
      </div>
    </div>
  );
}
