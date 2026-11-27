"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { createSurat } from "../actions";

const createSuratSchema = z.object({
  jenisSuratId: z.string().uuid("Jenis surat harus dipilih"),
  pendudukId: z.string().uuid("Penduduk harus dipilih"),
  keperluan: z.string().min(1, "Keperluan wajib diisi"),
  metodeTtd: z.enum(["MANUAL_BASAH", "INTERNAL_QR", "PSRE_CERTIFIED"]),
});

export default function BuatSuratPage() {
  const [options, setOptions] = useState<{ jenisSurat: any[]; statuses: string[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof createSuratSchema>>({
    resolver: zodResolver(createSuratSchema),
    defaultValues: {
      jenisSuratId: "",
      pendudukId: "",
      keperluan: "",
      metodeTtd: "MANUAL_BASAH",
    },
  });

  const handleSubmit = async (values: z.infer<typeof createSuratSchema>) => {
    setLoading(true);
    try {
      const result = await createSurat(values);
      if (result.success) {
        toast({
          title: "Berhasil",
          description: `Surat ${result.data.nomorSurat} telah dibuat.`,
        });
        form.reset();
      } else {
        toast({
          title: "Gagal",
          description: result.error || "Terjadi kesalahan",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Buat Surat Baru</h1>
          <p className="text-slate-600 mt-1">
            Isi data pemohon dan pilih jenis surat untuk mulai penerbitan.
          </p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 max-w-2xl">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Data Surat</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Jenis Surat</Label>
              <Select
                onValueChange={form.setValue("jenisSuratId", "")}
                value={form.getValues("jenisSuratId")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih jenis surat" />
                </SelectTrigger>
                <SelectContent>
                  {(options?.jenisSurat || []).map((j) => (
                    <SelectItem key={j.id} value={j.id}>
                      {j.nama} ({j.kodeKlasifikasi})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500">
                Pilih jenis surat yang akan diterbitkan.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Penduduk (Pemohon)</Label>
              <Select
                onValueChange={form.setValue("pendudukId", "")}
                value={form.getValues("pendudukId")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih penduduk" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="" disabled>
                    Data penduduk akan ditampilkan di sini
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500">
                Pilih penduduk dari data kependudukan desa.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Keperluan Surat</Label>
            <Input
              {...form.register("keperluan")}
              placeholder="Contoh: Untuk keperluan administrasi kependudukan"
            />
            {form.formState.errors.keperluan && (
              <p className="text-xs text-red-600">{form.formState.errors.keperluan.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Metode Tanda Tangan</Label>
            <Select
              onValueChange={form.setValue("metodeTtd")}
              value={form.getValues("metodeTtd")}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih metode TTD" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MANUAL_BASAH">Manual / Tanda Tangan Basah + QR</SelectItem>
                <SelectItem value="INTERNAL_QR">Tanda Tangan Digital Internal (QR Hash)</SelectItem>
                <SelectItem value="PSRE_CERTIFIED">Tanda Tangan Elektronik Tersertifikasi (PSrE)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => form.reset()}>
            Batal
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Membuat..." : "Buat Surat"}
          </Button>
        </div>
      </form>
    </div>
  );
}