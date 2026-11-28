"use client";

import { useCallback, useEffect, useState } from "react";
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
  PendudukFormValues,
  pendudukCreateSchema,
  pendudukUpdateSchema,
} from "@/lib/validations/penduduk";
import { createPenduduk, updatePenduduk } from "@/app/kependudukan/penduduk/actions";
import { Plus, Save, X, Loader2, ShieldAlert } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface FormPendudukProps {
  tenantId: string;
  options: {
    subWilayah: { id: string; nama: string; jenis: string }[];
    rt: { id: string; nomorRt: string; nama: string | null }[];
    rw: { id: string; nomorRw: string; nama: string | null }[];
    keluarga: { id: string; noKkMasked: string | null; alamat: string | null }[];
    suku: string[];
  };
  open?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
  initialData?: any;
}

export function FormPenduduk({
  tenantId,
  options,
  open = false,
  onClose,
  onSuccess,
  initialData,
}: FormPendudukProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(!!open);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const schema = initialData ? pendudukUpdateSchema : pendudukCreateSchema;

  const form = useForm<PendudukFormValues>({
    resolver: zodResolver(schema as any),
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

  useEffect(() => {
    setIsOpen(!!open);
  }, [open]);

  async function onSubmit(values: PendudukFormValues) {
    setIsSubmitting(true);
    try {
      if (initialData) {
        await updatePenduduk(
          initialData.id,
          values as Partial<PendudukFormValues>
        );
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

  const isEdit = !!initialData;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" disabled={isSubmitting}>
          {isEdit ? "Edit Penduduk" : "Tambah Penduduk"}
          <Plus className="ml-2 h-4 w-4" />
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit Penduduk" : "Tambah Penduduk"}</SheetTitle>
        </SheetHeader>
        {isEdit && (
          <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg text-xs text-blue-800">
            <ShieldAlert className="w-3 h-3 mr-1" />
            <span>
              NIK terenkripsi tidak dapat diubah dari sini. NIK saat ini:{" "}
              <span className="font-mono font-medium">{initialData?.nikMasked}</span>
            </span>
          </div>
        )}
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {!isEdit && (
                <div className="space-y-1">
                  <Label>NIK *</Label>
                  <Input
                    {...form.register("nik")}
                    type="text"
                    maxLength={16}
                    placeholder="16 digit angka"
                    className={form.formState.errors.nik ? "border-red-500" : ""}
                  />
                  {form.formState.errors.nik && (
                    <span className="text-xs text-red-600">
                      {form.formState.errors.nik.message}
                    </span>
                  )}
                </div>
              )}
              <div className="space-y-1">
                <Label>No. KK</Label>
                <Input
                  {...form.register("noKk")}
                  type="text"
                  maxLength={16}
                  placeholder="16 digit angka"
                />
                {form.formState.errors.noKk && (
                  <span className="text-xs text-red-600">
                    {form.formState.errors.noKk.message}
                  </span>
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
                  <span className="text-xs text-red-600">
                    {form.formState.errors.namaLengkap.message}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <Label>Jenis Kelamin *</Label>
                <Select {...form.register("jenisKelamin")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LAKI_LAKI">Laki-Laki</SelectItem>
                    <SelectItem value="PEREMPUAN">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
                {form.formState.errors.jenisKelamin && (
                  <span className="text-xs text-red-600">
                    {form.formState.errors.jenisKelamin.message}
                  </span>
                )}
              </div>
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
                {form.formState.errors.tanggalLahir && (
                  <span className="text-xs text-red-600">
                    {form.formState.errors.tanggalLahir.message}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                    <SelectItem value="D1">D1</SelectItem>
                    <SelectItem value="D2">D2</SelectItem>
                    <SelectItem value="D3">D3</SelectItem>
                    <SelectItem value="S1">S1</SelectItem>
                    <SelectItem value="S2">S2</SelectItem>
                    <SelectItem value="S3">S3</SelectItem>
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

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <Label>Keluarga (No KK)</Label>
                <Select {...form.register("keluargaId")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih keluarga" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Tidak terikat</SelectItem>
                    {options.keluarga.map((k) => (
                      <SelectItem key={k.id} value={k.id}>
                        {k.noKkMasked ?? "-"} - {k.alamat ?? "-"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>RT</Label>
                <Select {...form.register("rtId")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih RT" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">-</SelectItem>
                    {options.rt.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        RT {r.nomorRt}{r.nama ? ` - ${r.nama}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>RW</Label>
                <Select {...form.register("rwId")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih RW" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">-</SelectItem>
                    {options.rw.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        RW {r.nomorRw}{r.nama ? ` - ${r.nama}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Jorong / Dusun</Label>
                <Select {...form.register("subWilayahId")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih sub-wilayah" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">-</SelectItem>
                    {options.subWilayah.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.nama} ({s.jenis})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
    );
  }
