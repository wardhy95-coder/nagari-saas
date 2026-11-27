"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Input,
  Label,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui";
import {
  MutasiFormValues,
  mutasiFormSchema,
} from "@/lib/validations/mutasi";
import { createMutasi } from "@/app/(kependudukan)/mutasi/actions";
import { Plus, Save, Loader2, Upload } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface FormMutasiProps {
  tenantId: string;
  onSuccess?: () => void;
  initialData?: Partial<MutasiFormValues> & { id: string };
}

export function FormMutasi({
  tenantId,
  onSuccess,
  initialData,
}: FormMutasiProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(!!initialData);
  const [buktiFile, setBuktiFile] = useState<File | null>(null);
  async function onSubmit(values: MutasiFormValues) {
    setIsSubmitting(true);
    try {
      await createMutasi(values, buktiFile);
      toast({
        title: "Berhasil",
        description: "Data mutasi penduduk berhasil dicatat.",
      });
      setIsOpen(false);
      form.reset();
      setBuktiFile(null);
      onSuccess?.();
    } catch (err: any) {
      toast({
        title: "Gagal",
        description: err.message || "Terjadi kesalahan saat mencatat mutasi.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="outline">
            {initialData ? "Edit Mutasi" : "Catat Mutasi"}
            <Plus className="ml-2 h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{initialData ? "Edit Mutasi" : "Catat Mutasi Penduduk"}</SheetTitle>
          </SheetHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Penduduk *</Label>
                <Select {...form.register("pendudukId")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih penduduk" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Pilih penduduk...</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Jenis Mutasi *</Label>
                <Select {...form.register("jenisMutasi")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LAHIR">Lahir</SelectItem>
                    <SelectItem value="MATI">Mati</SelectItem>
                    <SelectItem value="PINDAH_KELUAR">Pindah Keluar</SelectItem>
                    <SelectItem value="DATANG">Datang</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Tanggal Mutasi</Label>
                <Input
                  {...form.register("tanggalMutasi")}
                  type="datetime-local"
                />
              </div>

              <div className="space-y-1">
                <Label>Bukti Berkas</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setBuktiFile(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => document.querySelector('input[type="file"]')?.click()}>
                    <Upload className="w-4 h-4 mr-1" /> Pilih Berkas
                  </Button>
                  {buktiFile && (
                    <span className="text-xs text-slate-500">{buktiFile.name}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Alamat Asal</Label>
                <Input {...form.register("alamatAsal")} placeholder="Alamat asal" />
              </div>

              <div className="space-y-1">
                <Label>Alamat Tujuan</Label>
                <Input {...form.register("alamatTujuan")} placeholder="Alamat tujuan" />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Keterangan</Label>
              <Input {...form.register("keterangan")} placeholder="Keterangan tambahan" />
            </div>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Simpan
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
  const { toast } = useToast();

  const form = useForm<MutasiFormValues>({
    resolver: zodResolver(mutasiFormSchema),
    defaultValues: {
      pendudukId: "",
      jenisMutasi: "LAHIR",
      tanggalMutasi: new Date().toISOString(),
      alamatAsal: "",
      alamatTujuan: "",
      keterangan: "",
      buktiFileUrl: "",
      ...initialData,
    },
  });