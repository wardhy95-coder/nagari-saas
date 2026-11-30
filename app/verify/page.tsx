import Link from "next/link";
import { ScanLine, ArrowLeft } from "lucide-react";
import { FormCariToken } from "@/components/surat/FormCariToken";

export default function VerifyIndexPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-md">
        <div className="card-soft p-6 sm:p-8">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
            <ScanLine className="h-7 w-7" />
          </div>
          <h1 className="text-center text-2xl font-bold text-navy">Verifikasi Surat</h1>
          <p className="mb-6 mt-2 text-center text-sm text-slate-600">
            Pindai QR pada surat, atau tempel token verifikasinya di sini.
          </p>
          <FormCariToken />
        </div>
        <Link href="/" className="mt-4 flex items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-500">
          <ArrowLeft className="h-4 w-4" /> Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}
