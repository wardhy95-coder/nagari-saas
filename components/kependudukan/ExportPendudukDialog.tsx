"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Download, Loader2, FileText, FileSpreadsheet } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ExportPendudukDialogProps {
  tenantId: string;
  data: Array<{ nikMasked: string; namaLengkap: string; [key: string]: any }>;
  onSuccess?: () => void;
  open?: boolean;
  onClose?: () => void;
}

export function ExportPendudukDialog({
  tenantId,
  data,
  onSuccess,
  open = false,
  onClose,
}: ExportPendudukDialogProps) {
  const [format, setFormat] = useState<"excel" | "pdf">("excel");
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/kependudukan/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          format,
          data,
        }),
      });

      if (!res.ok) throw new Error("Gagal mengekspor data");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `penduduk_${new Date().toISOString().slice(0, 10)}.${format === "excel" ? "xlsx" : "pdf"}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({ title: "Berhasil", description: `Data diekspor ke ${format.toUpperCase()}.` });
      onSuccess?.();
      onClose?.();
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ekspor Data Penduduk</DialogTitle>
          <DialogDescription>
            Pilih format berkas. Data yang diekspor adalah data masking (NIK tidak ditampilkan utuh).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 p-6">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Format</p>
            <div className="flex gap-2">
              <Button
                variant={format === "excel" ? "default" : "outline"}
                onClick={() => setFormat("excel")}
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
              </Button>
              <Button
                variant={format === "pdf" ? "default" : "outline"}
                onClick={() => setFormat("pdf")}
              >
                <FileText className="w-4 h-4 mr-2" /> PDF
              </Button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-sm text-blue-800">
            <Download className="w-4 h-4 mr-2" />
            Jumlah data: <strong>{data.length}</strong> penduduk
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onClose?.()}>
            Batal
          </Button>
          <Button onClick={handleExport} disabled={isExporting}>
            {isExporting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Download className="w-4 h-4 mr-2" />
            )}
            Ekspor {format.toUpperCase()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}