"use client";

import { useState, useCallback } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { Upload, Loader2, X, CheckCircle, AlertTriangle } from "lucide-react";
import * as XLSX from "xlsx";

interface ImportPendudukDialogProps {
  tenantId: string;
  onSuccess?: () => void;
  open?: boolean;
  onClose?: () => void;
}

export function ImportPendudukDialog({
  tenantId,
  onSuccess,
  open = false,
  onClose,
}: ImportPendudukDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<"upload" | "preview" | "result">("upload");
  const [preview, setPreview] = useState<any[]>([]);
  const [errors, setErrors] = useState<{ row: number; field: string; message: string }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; failed: number } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.match(/\.(xlsx|xls|csv)$/i)) {
      alert("Format file harus .xlsx, .xls, atau .csv");
      return;
    }
    setFile(f);
    setStep("preview");
    parseFile(f);
  };

  const parseFile = (f: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = ev.target?.result;
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
      setPreview(json as any[]);
    };
    reader.readAsArrayBuffer(f);
  };

  const validateRow = (row: any[], index: number) => {
    const rowErrors: { row: number; field: string; message: string }[] = [];
    const [nik, noKk, nama, jenisKelamin, tempatLahir, tanggalLahir, agama, pendidikan, pekerjaan, statusPerkawinan, hubunganKeluarga, suku] = row;

    if (!nik || String(nik).length !== 16 || !/^\d+$/.test(String(nik))) {
      rowErrors.push({ row: index + 2, field: "NIK", message: "NIK harus 16 digit angka" });
    }
    if (!nama || String(nama).trim().length < 2) {
      rowErrors.push({ row: index + 2, field: "Nama", message: "Nama minimal 2 karakter" });
    }
    if (!jenisKelamin || !["LAKI_LAKI", "PEREMPUAN"].includes(String(jenisKelamin))) {
      rowErrors.push({ row: index + 2, field: "Jenis Kelamin", message: "Harus LAKI_LAKI atau PEREMPUAN" });
    }

    return rowErrors;
  };

  const handlePreview = () => {
    const rows = preview as any[][];
    const dataRows = rows.slice(1);
    const allErrors: { row: number; field: string; message: string }[] = [];
    const validRows: any[] = [];

    dataRows.forEach((row, i) => {
      const errs = validateRow(row, i + 1);
      if (errs.length > 0) {
        allErrors.push(...errs);
      } else {
        validRows.push({
          nik: row[0],
          noKk: row[1] || null,
          namaLengkap: row[2],
          jenisKelamin: row[3],
          tempatLahir: row[4] || null,
          tanggalLahir: row[5] || null,
          agama: row[6] || null,
          pendidikan: row[7] || null,
          pekerjaan: row[8] || null,
          statusPerkawinan: row[9] || null,
          hubunganKeluarga: row[10] || null,
          suku: row[11] || null,
        });
      }
    });

    setErrors(allErrors);
    setPreview(validRows);
  };

  const handleImport = async () => {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/kependudukan/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          data: preview,
        }),
      });
      const result = await res.json();
      setImportResult(result);
      setStep("result");
      if (result.success > 0) {
        onSuccess?.();
      }
    } catch (err: any) {
      alert(err.message || "Gagal mengimpor data");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Impor Data Penduduk (Excel)</DialogTitle>
          <DialogDescription>
            Unggah file Excel/CSV dengan kolom: NIK, No KK, Nama, Jenis Kelamin, Tempat Lahir, Tanggal Lahir, Agama, Pendidikan, Pekerjaan, Status Perkawinan, Hubungan Keluarga, Suku.
          </DialogDescription>
        </DialogHeader>

        {step === "upload" && (
          <div className="p-8 text-center border-2 border-dashed border-slate-300 rounded-xl hover:border-emerald-500 transition">
            <Upload className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <p className="text-sm text-slate-600 mb-4">Klik atau seret file Excel/CSV di sini</p>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileChange} className="hidden" />
            <Button
              onClick={() => {
                const el = document.querySelector('input[type="file"]') as HTMLInputElement | null;
                el?.click();
              }}
              variant="outline"
            >
              Pilih File
            </Button>
          </div>
        )}

        {step === "preview" && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">Preview Data ({preview.length} baris)</h3>
              <Button variant="outline" onClick={() => setStep("upload")}>
                <X className="w-4 h-4 mr-1" /> Pilih File Lain
              </Button>
            </div>

            {errors.length > 0 && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm mb-4">
                <AlertTriangle className="w-4 h-4 mr-2" />
                Ditemukan {errors.length} error validasi. Perbaiki sebelum mengimpor.
              </div>
            )}

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600">
                    <th className="p-3 border">No</th>
                    <th className="p-3 border">NIK</th>
                    <th className="p-3 border">Nama</th>
                    <th className="p-3 border">Jenis Kelamin</th>
                    <th className="p-3 border">Tempat Lahir</th>
                    <th className="p-3 border">Tanggal Lahir</th>
                    <th className="p-3 border">Agama</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 20).map((row, i) => (
                    <tr key={i} className="border-b">
                      <td className="p-3">{i + 1}</td>
                      <td className="p-3 font-mono tabular-nums">{row.nik}</td>
                      <td className="p-3">{row.namaLengkap}</td>
                      <td className="p-3">{row.jenisKelamin}</td>
                      <td className="p-3">{row.tempatLahir || "-"}</td>
                      <td className="p-3">{row.tanggalLahir || "-"}</td>
                      <td className="p-3">{row.agama || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setStep("upload")}>
                Kembali
              </Button>
              <Button onClick={handleImport} disabled={isProcessing || errors.length > 0}>
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4 mr-2" />
                )}
                Impor Data
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === "result" && (
          <div className="p-8 text-center">
            <CheckCircle className="h-12 w-12 text-emerald-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900">Impor Selesai</h3>
            <p className="text-slate-600 mb-6">
              Berhasil: <span className="font-semibold">{importResult?.success ?? 0}</span> baris<br />
              Gagal: <span className="font-semibold text-red-600">{importResult?.failed ?? 0}</span> baris
            </p>
            <DialogFooter>
              <Button onClick={() => {
                setStep("upload");
                setFile(null);
                setPreview([]);
                setErrors([]);
                setImportResult(null);
                onClose?.();
              }}>
                Selesai
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
