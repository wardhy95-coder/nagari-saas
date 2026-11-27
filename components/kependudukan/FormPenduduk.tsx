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
  Textarea,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  Switch,
} from "@/components/ui";
import {
  PendudukFormValues,
  pendudukFormSchema,
} from "@/lib/validations/penduduk";
import { createPenduduk, updatePenduduk } from "@/app/(kependudukan)/penduduk/actions";
import { Plus, Save, X, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface FormPendudukProps {
  tenantId: string;
  onSuccess?: () => void;
  initialData?: Partial<PendudukFormValues> & { id: string };
}

export function FormPenduduk({
  tenantId,
  onSuccess,
  initialData,
}: FormPendudukProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(!!initialData);
  const { toast } = useToast();

  const form = useForm<PendudukFormValues>({
    resolver: zodResolver(pendudukFormSchema),
    defaultValues: {
      nik: "",
      noKk: "",
      namaLengkap: "",
      jenisKelamin: "LAKI_LAKI",
      tempatLahir: "",
      tanggalLahir: "",
      agama: "",
      pendidikan: "",
      pekerjaan: "",
      statusPerkawinan: "",
      hubunganKeluarga: "",
      suku: "",
      statusHidup: "HIDUP",
      keluargaId: undefined,
      rtId: undefined,
      rwId: undefined,
      subWilayahId: undefined,
      ...initialData,
    },
  });

  async function onSubmit(values: PendudukFormValues) {
    setIsSubmitting(true);
    try {
      if (initialData) {
        await updatePenduduk(initialData.id, values);
        toast({
          title: "Berhasil",
          description: "Data penduduk berhasil diperbarui.",
        });
      } else {
        await createPenduduk(values);
        toast({
          title: "Berhasil",
          description: "Penduduk baru berhasil ditambahkan.",
        });
      }
      setIsOpen(false);
      form.reset();
      onSuccess?.();
    } catch (err: any) {
      toast({
        title: "Gagal",
        description: err.message || "Terjadi kesalahan saat menyimpan data.",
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
            {initialData ? "Edit Penduduk" : "Tambah Penduduk"}
            <Plus className="ml-2 h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{initialData ? "Edit Penduduk" : "Tambah Penduduk"}</SheetTitle>
          </SheetHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Tempat Lahir</Label>
                <Input {...form.register("tempatLahir")} placeholder="Tempat lahir" />
              </div>

              <div className="space-y-1">
                <Label>Tanggal Lahir</Label>
                <Input
                  {...form.register("tanggalLahir")}
                  type="date"
                  className={form.formState.errors.tanggalLahir ? "border-red-500" : ""}
                />
              </div>

              <div className="space-y-1">
                <Label>Agama</Label>
                <Select {...form.register("agama")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih agama" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ISLAM">Islam</SelectItem>
                    <SelectItem value="KRISTEN_PROTESTAN">Kristen Protestan</SelectItem>
                    <SelectItem value="KRISTEN_KATOLIK">Kristen Katholik</SelectItem>
                    <SelectItem value="HINDU">Hindu</SelectItem>
                    <SelectItem value="BUDHA">Budha</SelectItem>
                    <SelectItem value="KONGHUCU">Konghucu</SelectItem>
                    <SelectItem value="LAINNYA">Lainnya</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Pendidikan</Label>
                <Select {...form.register("pendidikan")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih pendidikan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TIDAK_SEKOLAH">Tidak Sekolah</SelectItem>
                    <SelectItem value="SD">SD</SelectItem>
                    <SelectItem value="SMP">SMP</SelectItem>
                    <SelectItem value="SMA">SMA</SelectItem>
                    <SelectItem value="S1">S1</SelectItem>
                    <SelectItem value="LAINNYA">Lainnya</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Pekerjaan</Label>
                <Input {...form.register("pekerjaan")} placeholder="Pekerjaan" />
              </div>

              <div className="space-y-1">
                <Label>Status Perkawinan</Label>
                <Select {...form.register("statusPerkawinan")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BELUM_KAWIN">Belum Kawin</SelectItem>
                    <SelectItem value="KAWIN">Kawin</SelectItem>
                    <SelectItem value="CERAI_HIDUP">Cerai Hidup</SelectItem>
                    <SelectItem value="CERAI_MATI">Cerai Mati</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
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
                <Label>Hubungan Keluarga</Label>
                <Select {...form.register("hubunganKeluarga")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih hubungan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KEPALA_KELUARGA">Kepala Keluarga</SelectItem>
                    <SelectItem value="ISTRI_SUAMI">Istri / Suami</SelectItem>
                    <SelectItem value="ANAK">Anak</SelectItem>
                    <SelectItem value="MENARA">Menara</SelectItem>
                    <SelectItem value="LAINNYA">Lainnya</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Suku</Label>
                <Input {...form.register("suku")} placeholder="Suku (opsional)" />
              </div>

              <div className="space-y-1">
                <Label>Status Hidup *</Label>
                <Select {...form.register("statusHidup")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HIDUP">Hidup</SelectItem>
                    <SelectItem value="MENINGGAL">Meninggal</SelectItem>
                    <SelectItem value="PINDAH">Pindah</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{initialData ? "Edit Penduduk" : "Tambah Penduduk"}</SheetTitle>
          </SheetHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>NIK *</Label>
                <Input
                  {...form.register("nik")}
                  type="text"
                  maxLength={16}
                  placeholder="16 digit"
                  className={form.formState.errors.nik ? "border-red-500" : ""}
                />
                {form.formState.errors.nik && (
                  <span className="text-xs text-red-600">{form.formState.errors.nik.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <Label>No. KK</Label>
                <Input
                  {...form.register("noKk")}
                  type="text"
                  maxLength={16}
                  placeholder="16 digit"
                  className={form.formState.errors.noKk ? "border-red-500" : ""}
                />
                {form.formState.errors.noKk && (
                  <span className="text-xs text-red-600">{form.formState.errors.noKk.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <Label>Nama Lengkap *</Label>
                <Input
                  {...form.register("namaLengkap")}
                  placeholder="Nama lengkap"
                  className={form.formState.errors.namaLengkap ? "border-red-500" : ""}
                />
                {form.formState.errors.namaLengkap && (
                  <span className="text-xs text-red-600">{form.formState.errors.namaLengkap.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <Label>Jenis Kelamin *</Label>
                <Select
                  {...form.register("jenisKelamin")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LAKI_LAKI">Laki-Laki</SelectItem>
                    <SelectItem value="PEREMPUAN">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
                {form.formState.errors.jenisKelamin && (
                  <span className="text-xs text-red-600">{form.formState.errors.jenisKelamin.message}</span>
                )}
              </div>