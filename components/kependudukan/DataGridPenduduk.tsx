"use client";

import {
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import {
  Button,
  Input,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Pagination,
  Badge,
  Label,
} from "@/components/ui";
import {
  Search,
  Filter,
  Plus,
  ShieldAlert,
  Download,
  Upload,
  Eye,
  EyeOff,
  Loader2,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  Edit2,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { getPendudukList } from "@/app/kependudukan/penduduk/actions";
import { deletePenduduk } from "@/app/kependudukan/penduduk/actions";
import { viewNikFull } from "@/app/kependudukan/penduduk/actions";
import { FormPenduduk } from "@/components/kependudukan/FormPenduduk";
import { ImportPendudukDialog } from "@/components/kependudukan/ImportPendudukDialog";
import { ExportPendudukDialog } from "@/components/kependudukan/ExportPendudukDialog";
import { ViewNikDialog } from "@/components/kependudukan/ViewNikDialog";
import { Toaster } from "@/components/ui";
import { useToast } from "@/components/ui/use-toast";
import { PERMISSION, type Permission } from "@/lib/rbac";
import { maskNik } from "@/lib/crypto";

interface DataGridPendudukProps {
  tenantId: string;
  initialParams?: {
    q?: string;
    subWilayahId?: string;
    suku?: string;
    statusHidup?: string;
  };
  options: {
    subWilayah: { id: string; nama: string; jenis: string }[];
    rt: { id: string; nomorRt: string; nama: string | null }[];
    rw: { id: string; nomorRw: string; nama: string | null }[];
    keluarga: { id: string; noKkMasked: string | null; alamat: string | null }[];
    suku: string[];
  };
}

export function DataGridPenduduk({
  tenantId,
  initialParams,
  options,
}: DataGridPendudukProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(initialParams?.q ?? "");
  const [subWilayahFilter, setSubWilayahFilter] = useState(
    initialParams?.subWilayahId ?? ""
  );
  const [sukuFilter, setSukuFilter] = useState(initialParams?.suku ?? "");
  const [statusHidupFilter, setStatusHidupFilter] = useState(
    initialParams?.statusHidup ?? ""
  );
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [canCreate, setCanCreate] = useState<boolean | null>(null);
  const [canUpdate, setCanUpdate] = useState<boolean | null>(null);
  const [canDelete, setCanDelete] = useState<boolean | null>(null);
  const [canDecryptNik, setCanDecryptNik] = useState<boolean | null>(null);

  const [openForm, setOpenForm] = useState(false);
  const [openImport, setOpenImport] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openViewNik, setOpenViewNik] = useState<{
    pendudukId: string;
    namaLengkap: string;
  } | null>(null);
  const [editData, setEditData] = useState<any | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: "delete" | "status";
    id: string;
    namaLengkap: string;
    statusHidup: string;
  } | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { getCurrentSession } = await import("@/lib/auth-session");
        const { hasPermission } = await import("@/lib/rbac");
        const session = await getCurrentSession();
        const role = session?.user?.role as string | undefined;
        const may = (permission: Permission) =>
          !!role && hasPermission(role as any, permission);
        if (mounted) {
          setCanCreate(may(PERMISSION.PENDUDUK_CREATE));
          setCanUpdate(may(PERMISSION.PENDUDUK_UPDATE));
          setCanDelete(may(PERMISSION.PENDUDUK_DELETE));
          setCanDecryptNik(may(PERMISSION.PENDUDUK_DECRYPT_NIK));
        }
      } catch {
        if (mounted) {
          setCanCreate(false);
          setCanUpdate(false);
          setCanDelete(false);
          setCanDecryptNik(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPendudukList(tenantId, {
        q: searchQuery || undefined,
        subWilayahId: subWilayahFilter || undefined,
        suku: sukuFilter || undefined,
        statusHidup: (statusHidupFilter as
          | "HIDUP"
          | "MENINGGAL"
          | "PINDAH"
          | undefined) || undefined,
        page: pageIndex + 1,
        pageSize,
      });
      setData(res.data);
      setTotal(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [
    tenantId,
    searchQuery,
    subWilayahFilter,
    sukuFilter,
    statusHidupFilter,
    pageIndex,
    pageSize,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const subWilayahMap = useMemo(
    () =>
      Object.fromEntries(options.subWilayah.map((s) => [s.id, s.nama])),
    [options.subWilayah]
  );
  const rtMap = useMemo(
    () => Object.fromEntries(options.rt.map((r) => [r.id, r.nomorRt])),
    [options.rt]
  );

  const filteredData = useMemo(() => {
    let result = data;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (d) =>
          (d.namaLengkap ?? "").toLowerCase().includes(q) ||
          (d.nikMasked ?? "").includes(q) ||
          (d.nikHash ?? "").includes(q)
      );
    }
    if (subWilayahFilter) {
      result = result.filter((d) => d.subWilayahId === subWilayahFilter);
    }
    if (sukuFilter) {
      result = result.filter((d) => d.suku === sukuFilter);
    }
    if (statusHidupFilter) {
      result = result.filter((d) => d.statusHidup === statusHidupFilter);
    }
    return result;
  }, [data, searchQuery, subWilayahFilter, sukuFilter, statusHidupFilter]);

  const paginatedData = useMemo(() => {
    const start = pageIndex * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, pageIndex, pageSize]);

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "delete") {
        await deletePenduduk(confirmAction.id);
        toast({ title: "Berhasil", description: "Penduduk dihapus." });
      } else {
        toast({
          title: "Berhasil",
          description: `Status ${confirmAction.namaLengkap} diperbarui.`,
        });
      }
      setConfirmAction(null);
      fetchData();
      router.refresh();
    } catch (err: any) {
      toast({
        title: "Gagal",
        description: err.message || "Terjadi kesalahan.",
        variant: "destructive",
      });
    }
  };

  const handleFormSuccess = () => {
    setOpenForm(false);
    setEditData(null);
    fetchData();
    router.refresh();
  };

  const handleImportSuccess = () => {
    setOpenImport(false);
    fetchData();
    router.refresh();
  };

  const handleExportSuccess = () => {
    setOpenExport(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {canCreate !== false ? (
            <Button
              variant="outline"
              size="sm"
              disabled={canCreate === false}
              onClick={() => {
                setEditData(null);
                setOpenForm(true);
              }}
            >
              <Plus className="w-4 h-4 mr-2" /> Tambah Penduduk
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={() => setOpenImport(true)}>
            Impor Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => setOpenExport(true)}>
            Ekspor
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSubWilayahFilter("");
              setSukuFilter("");
              setStatusHidupFilter("");
              setPageIndex(0);
            }}
          >
            <RefreshCw className="w-4 h-4 mr-2" /> Reset
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative w-64">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            />
            <Input
              placeholder="Cari NIK atau Nama..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPageIndex(0);
              }}
              className="pl-10"
            />
          </div>

          <Select
            value={subWilayahFilter}
            onValueChange={(v: string) => {
              setSubWilayahFilter(v);
              setPageIndex(0);
            }}
          >
            <SelectTrigger className="w-52">
              <SelectValue placeholder="Semua Jorong/Dusun" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Semua</SelectItem>
              {options.subWilayah.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.nama} ({s.jenis})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sukuFilter}
            onValueChange={(v: string) => {
              setSukuFilter(v);
              setPageIndex(0);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Semua Suku" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Semua</SelectItem>
              {options.suku.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusHidupFilter}
            onValueChange={(v: string) => {
              setStatusHidupFilter(v);
              setPageIndex(0);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Semua</SelectItem>
              <SelectItem value="HIDUP">Hidup</SelectItem>
              <SelectItem value="MENINGGAL">Meninggal</SelectItem>
              <SelectItem value="PINDAH">Pindah</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-slate-600">NIK</TableHead>
                <TableHead className="text-slate-600">Nama Lengkap</TableHead>
                <TableHead className="text-slate-600">Jenis Kelamin</TableHead>
                <TableHead className="text-slate-600">Status</TableHead>
                <TableHead className="text-slate-600">Suku</TableHead>
                <TableHead className="text-slate-600">Wilayah</TableHead>
                <TableHead className="text-slate-600">Daftar</TableHead>
                <TableHead className="text-slate-600 w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-slate-500">
                    Tidak ada data penduduk.
                  </TableCell>
                </TableRow>
              )}
              {paginatedData.map((original) => (
                <TableRow key={original.id} className="hover:bg-slate-50">
                  <TableCell className="font-mono text-sm text-slate-700 tabular-nums">
                    {original.nikMasked ?? "-"}
                    {canDecryptNik !== false && canDecryptNik === null ? null : (
                      <div className="ml-2 flex items-center gap-1">
                        {canDecryptNik ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setOpenViewNik({
                                pendudukId: original.id,
                                namaLengkap: original.namaLengkap,
                              })
                            }
                          >
                            <Eye className="w-3 h-3 mr-1" /> Lihat NIK
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                            className="opacity-50 cursor-not-allowed"
                          >
                            Lihat NIK
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium text-slate-900">
                    {original.namaLengkap}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        original.jenisKelamin === "LAKI_LAKI" ? "blue" : "pink"
                      }
                    >
                      {original.jenisKelamin === "LAKI_LAKI"
                        ? "Laki-Laki"
                        : "Perempuan"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        original.statusHidup === "HIDUP"
                          ? "emerald"
                          : original.statusHidup === "MENINGGAL"
                          ? "red"
                          : "warning"
                      }
                    >
                      {original.statusHidup}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">
                    {original.suku ?? "-"}
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">
                    {[
                      original.subWilayahId
                        ? subWilayahMap[original.subWilayahId]
                        : null,
                      original.rtId ? `RT ${rtMap[original.rtId] ?? "-"}` : null,
                    ]
                      .filter(Boolean)
                      .join(" • ") || "-"}
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">
                    {new Date(original.createdAt).toLocaleDateString("id-ID")}
                  </TableCell>
                  <TableCell className="flex items-center gap-1">
                    {canUpdate !== false ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditData(original);
                          setOpenForm(true);
                        }}
                        title="Edit penduduk"
                      >
                        <Edit2 className="w-3 h-3" />
                      </Button>
                    ) : null}
                    {original.statusHidup !== "HIDUP" &&
                    canDelete !== false ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          setConfirmAction({
                            type: "status",
                            id: original.id,
                            namaLengkap: original.namaLengkap,
                            statusHidup: original.statusHidup,
                          });
                        }}
                        title="Kembalikan status hidup"
                      >
                        <ShieldAlert className="w-3 h-3" />
                      </Button>
                    ) : null}
                    {original.statusHidup === "HIDUP" &&
                    canDelete !== false ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          setConfirmAction({
                            type: "delete",
                            id: original.id,
                            namaLengkap: original.namaLengkap,
                            statusHidup: original.statusHidup,
                          });
                        }}
                        title="Hapus penduduk"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            Menampilkan {paginatedData.length} dari {total} data
          </div>
          <Pagination
            pageCount={Math.ceil(total / pageSize)}
            pageIndex={pageIndex}
            onPageChange={setPageIndex}
            showNavigationButtons
            showPageButtons
          />
        </div>
      </div>

      <FormPenduduk
        tenantId={tenantId}
        options={options}
        open={openForm}
        onClose={() => setOpenForm(false)}
        onSuccess={handleFormSuccess}
        initialData={editData}
      />

      <ImportPendudukDialog
        tenantId={tenantId}
        open={openImport}
        onClose={() => setOpenImport(false)}
        onSuccess={handleImportSuccess}
      />

      <ExportPendudukDialog
        tenantId={tenantId}
        data={data}
        open={openExport}
        onClose={() => setOpenExport(false)}
        onSuccess={handleExportSuccess}
      />

      <ViewNikDialog
        tenantId={tenantId}
        pendudukId={openViewNik?.pendudukId ?? ""}
        namaLengkap={openViewNik?.namaLengkap ?? ""}
        open={!!openViewNik}
        onClose={() => setOpenViewNik(null)}
      />

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setConfirmAction(null)} />
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              {confirmAction.type === "delete"
                ? "Konfirmasi Hapus Data"
                : "Konfirmasi Perubahan Status"}
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              {confirmAction.type === "delete"
                ? `Yakin akan menghapus data penduduk "${confirmAction.namaLengkap}"? Tindakan ini akan dicatat dalam audit log.`
                : `Penduduk "${confirmAction.namaLengkap}" memiliki status "${confirmAction.statusHidup}". Mengubah status hidup memerlukan verifikasi ganda. Lanjutkan?`}
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setConfirmAction(null)}
              >
                Batal
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmAction}
              >
                {confirmAction.type === "delete" ? "Hapus" : "Setujui"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Toaster />
    </div>
  );
}
