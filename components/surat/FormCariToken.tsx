"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function FormCariToken() {
  const router = useRouter();
  const [v, setV] = useState("");
  const [err, setErr] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const t = v.trim().split("/").pop() ?? "";
    if (!uuidRe.test(t)) {
      setErr("Token tidak valid. Salin dari QR atau tautan pada surat.");
      return;
    }
    setErr("");
    router.push(`/verify/${t}`);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label htmlFor="token" className="block text-sm font-medium text-navy-700">Token atau tautan verifikasi</label>
      <input
        id="token"
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        className="input-soft font-mono text-sm"
        autoComplete="off"
      />
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <button type="submit" className="btn-primary w-full gap-2">
        <Search className="h-4 w-4" /> Periksa Surat
      </button>
    </form>
  );
}
