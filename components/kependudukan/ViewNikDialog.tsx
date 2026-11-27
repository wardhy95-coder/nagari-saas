"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Eye, EyeOff, Loader2, X, ShieldAlert, Copy } from "lucide-react";
import { viewNikFull } from "@/app/(kependudukan)/penduduk/actions";
import { useToast } from "@/components/ui/use-toast";

interface ViewNikDialogProps {
  tenantId: string;
  pendudukId: string;
  namaLengkap: string;
  onClose?: () => void;
  open?: boolean;
}

export function ViewNikDialog({
  tenantId,
  pendudukId,
  namaLengkap,
  onClose,
  open = false,
}: ViewNikDialogProps) {
  const [nikUtuh, setNikUtuh] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const { toast } = useToast();

  async function handleView() {
    setLoading(true);
    setError(null);
    try {
      const res = await viewNikFull(tenantId, pendudukId);
      setNikUtuh(res.nikUtuh);
      setRevealed(true);
      toast({
        title: "NIK Ditampilkan",
        description: `NIK untuk ${namaLengkap} berhasil didekripsi.`,
      });
    } catch (err: any) {
      setError(err.message || "Gagal mendekripsi NIK.");
      toast({
        title: "Gagal",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Lihat NIK Utuh</DialogTitle>
          <DialogDescription>
            NIK untuk <strong>{namaLengkap}</strong> akan ditampilkan. Tindakan ini dicatat dalam audit log.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            <p className="mt-2 text-sm text-slate-600">Mendekripsi NIK...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            <ShieldAlert className="w-5 h-5 mr-2" /> {error}
          </div>
        ) : revealed && nikUtuh ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-100">
              <div>
                <p className="text-xs text-green-600 font-semibold uppercase tracking-wider">NIK Utuh</p>
                <p className="font-mono text-lg font-bold text-slate-900">{nikUtuh}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(nikUtuh);
                  toast({ title: "Disalin", description: "NIK telah disalin ke clipboard." });
                }}
              >
                <Copy className="w-4 h-4" /> Salin
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              NIK hanya ditampilkan sesaat. Tutup dialog untuk menyembunyikan kembali.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8">
            <EyeOff className="h-8 w-8 text-slate-400 mb-2" />
            <p className="text-sm text-slate-600">NIK belum ditampilkan</p>
            <Button
              onClick={handleView}
              disabled={revealed}
              className="w-full mt-4"
            >
              {revealed ? "Sudah Ditampilkan" : "Tampilkan NIK Utuh"}
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button onClick={() => onClose?.()}>Tutup</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}