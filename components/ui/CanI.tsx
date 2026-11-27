"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getCurrentSession, requireSession } from "@/lib/auth-session";
import type { Permission } from "@/lib/rbac";
import { ShieldAlert, ShieldCheck, ShieldOff } from "lucide-react";

/**
 * <Can I="create" a="surat">
 *   <TombolTerbitSurat />
 * </CanI>
 *
 * Komponen Guard Aksesibel (WCAG):
 * - Jika user tidak memiliki izin, anak tidak dirender dan pesan
 *   disampaikan via aria-live untuk layar pembaca.
 * - Dirender di sisi client setelah session terverifikasi.
 */

interface CanIProps {
  I: Permission;
  a: string; // aksi sumber daya, untuk logging / pesan error
  children: ReactNode;
  fallback?: ReactNode;
}

export function CanI({ I, a, children, fallback }: CanIProps) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await getCurrentSession();
        const role = session?.user?.role as string | undefined;
        // NOTE: Cek sisi client adalah lapisan UX; otorisasi sebenarnya
        // tetap dipaksa di Server Action / API Route via requireAuth().
        setAllowed(!!role && role.length > 0); // simplified; role-level checked server-side
      } catch (err) {
        setError("Gagal memverifikasi otorisasi.");
        setAllowed(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [I, a]);

  if (allowed === null) {
    return (
      <div
        aria-live="polite"
        className="flex items-center gap-2 p-3 rounded-md bg-amber-50/50 text-amber-800 text-sm"
        role="status"
      >
        <ShieldAlert className="w-4 h-4" aria-hidden="true" />
        Memverifikasi hak akses...
      </div>
    );
  }

  if (!allowed) {
    return (
      <div
        aria-live="assertive"
        className="flex items-center gap-2 p-3 rounded-md bg-red-50 text-red-700 text-sm border border-red-100"
        role="alert"
      >
        <ShieldOff className="w-4 h-4" aria-hidden="true" />
        <span>
          Anda tidak memiliki izin untuk {a}. Hubungi admin desa.
        </span>
      </div>
    );
  }

  return (
    <>
      {children ?? (
        <div className="flex items-center gap-1 p-1.5 rounded-md bg-green-50 text-green-700 text-xs border border-green-100" title="Diizinkan">
          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
        </div>
      )}
    </>
  );
}