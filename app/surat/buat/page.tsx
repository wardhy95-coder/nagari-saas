"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { createSurat } from "../actions";
import { ChevronRight, FileText, User, CheckCircle, Mail } from "lucide-react";

const createSuratSchema = z.object({
  jenisSuratId: z.string().uuid("Jenis surat harus dipilih"),
  pendudukId: z.string().uuid("Penduduk harus dipilih"),
  keperluan: z.string().min(1, "Keperluan wajib diisi"),
  metodeTtd: z.enum(["MANUAL_BASAH", "INTERNAL_QR", "PSRE_CERTIFIED"]),
});

type WizardStep = 1 | 2 | 3 | 4;

const STEP_LABELS: Record<WizardStep, string> = {
  1: "Jenis Surat",
  2: "Cari Pemohon",
  3: "Data & Keperluan",
  4: "Draf / Ajukan",
};

export default function BuatSuratPage() {
  const [step, setStep] = useState<WizardStep>(1);
  const [options, setOptions] = useState<{ jenisSurat: any[]; statuses: string[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof createSuratSchema>>({
    resolver: zodResolver(createSuratSchema),
    defaultValues: {
      jenisSuratId: "",
      pendudukId: "",
      keperluan: "",
      metodeTtd: "MANUAL_BASAH",
      dataTambahan: {},
    },
  });

  const { toast } = useToast();

  const isLastStep = step === 4;
  const isFirstStep = step === 1;

  async function handleSubmit(values: z.infer<typeof createSuratSchema>) {
    setLoading(true);
    try {
      const result = await createSurat(values);
      toast({
        title: "Berhasil",
        description: `Surat ${(result as any).nomorSurat} telah dibuat.`,
      });
      form.reset();
      setStep(1);
    } catch (err: any) {
      toast({
        title: "Gagal",
        description: err.message || "Terjadi kesalahan",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tabular-nums">Buat Surat Baru</h1>
          <p className="text-slate-600 mt-1">
            Alur buat surat dalam {STEP_LABELS[1]} hingga {STEP_LABELS[4]}.
          </p>
        </div>
      </div>

      {/* Progress steps */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between text-sm font-medium">
          {[1, 2, 3, 4].map((n) => {
            const active = step === n;
            const done = step > n;
            return (
              <div key={n} className="flex items-center gap-2">
                {n > 1 && (
                  <ChevronRight className={`w-3 h-3 ${done ? "text-emerald-500" : "text-slate-300"}`} />
                )}
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${done ? "bg-emerald-100 text-emerald-700" : active ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-400"}`}>
                  {done ? <CheckCircle className="w-3 h-3" /> : n}
                </div>
                <span className={done ? "text-emerald-700 font-semibold" : active ? "text-emerald-700 font-semibold" : "text-slate-500"}>
                  {STEP_LABELS[n as WizardStep]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form steps */}
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 max-w-2xl">
        {/* Step 1: Jenis Surat */}
        {step === 1 && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" /> Jenis Surat
            </h2>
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
            </div>
            <div className="mt-6 flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(2)}
                disabled={!form.getValues("jenisSuratId")}
              >
                Lanjut <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Cari Pemohon */}
        {step === 2 && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" /> Cari Pemohon
            </h2>
            <div className="space-y-4">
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
                      Pilih penduduk dari data kependudukan desa.
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500">
                  Data penduduk diambil dari master kependudukan desa/nagari.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                <ChevronRight className="w-4 h-4 mr-2 rotate-180" /> Kembali
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(3)}
                disabled={!form.getValues("pendudukId")}
              >
                Lanjut <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Data & Keperluan */}
        {step === 3 && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-600" /> Data &amp; Keperluan
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Keperluan Surat</Label>
                <Input
                  {...form.register("keperluan")}
                  placeholder="Contoh: Untuk keperluan administrasi kependudukan"
                />
                {form.formState.errors.keperluan && (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.keperluan.message}
                  </p>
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
                    <SelectItem value="MANUAL_BASAH">
                      Manual / Tanda Tangan Basah + QR
                    </SelectItem>
                    <SelectItem value="INTERNAL_QR">
                      Tanda Tangan Digital Internal (QR Hash)
                    </SelectItem>
                    <SelectItem value="PSRE_CERTIFIED">
                      Tanda Tangan Elektronik Tersertifikasi (PSrE)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-6 flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                <ChevronRight className="w-4 h-4 mr-2 rotate-180" /> Kembali
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(4)}
              >
                Lanjut <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
          )}
        {/* Step 4: Draf / Ajukan */}
        {step === 4 && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" /> Draf / Ajukan
            </h2>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Ringkasan</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between border-b pb-1">
                  <span className="text-slate-500">Jenis Surat</span>
                  <span className="font-mono text-slate-700">
                    {options?.jenisSurat.find((j) => j.id === form.getValues("jenisSuratId"))?.nama ||
                      "-"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-slate-500">Pemohon</span>
                  <span className="font-medium text-slate-700">
                    {form.getValues("pendudukId") ? "Terpilih" : "Belum dipilih"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-slate-500">Keperluan</span>
                  <span className="text-slate-700">{form.getValues("keperluan") || "-"}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-slate-500">Metode TTD</span>
                  <span className="text-slate-700">{form.getValues("metodeTtd")}</span>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(3)}>
                <ChevronRight className="w-4 h-4 mr-2 rotate-180" /> Kembali
              </Button>
              <Button type="submit" disabled={loading} className="bg-emerald-700 hover:bg-emerald-800">
                {loading ? "Membuat..." : "Ajukan & Buat Surat"}
              </Button>
            </div>
          </div>
        )}
      </form>

      <div className="mt-4 text-center text-xs text-slate-400">
        NIK pemohon ditampilkan secara masked (terenkripsi) sesuai UU PDP.
      </div>
    </div>
  );
}