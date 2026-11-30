"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CopyHash({ value }: { value: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setOk(true);
          setTimeout(() => setOk(false), 2000);
        } catch {
          setOk(false);
        }
      }}
      className="btn-ghost w-full gap-2"
    >
      {ok ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {ok ? "Tersalin" : "Salin Hash"}
    </button>
  );
}
