"use client";

import {
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  useReactTable,
  type SortingState,
  type ColumnFiltersState,
} from "@tanstack/react-table";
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
  ScrollArea,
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
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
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
  const [sorting, setSorting] = useState<SortingState>([]);

  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [canCreate, setCanCreate] = useState<boolean | null>(null);
  const [canUpdate, setCanUpdate] = useState<boolean | null>(null);
  const [canDelete, setCanDelete] = useState<boolean | null>(null);
  const [canDecryptNik, setCanDecryptNik] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { getCurrentSession } = await import("@/lib/auth-session");
        const { hasPermission } = await import("@/lib/rbac");
        const session = await getCurrentSession();
        const role = session?.user?.role as string | undefined;
        const may = (permission: string) =>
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
        statusHidup: statusHidupFilter || undefined,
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

  const columns: ColumnDef<any>[] = useMemo(
    () => [
      {
        accessorKey: "nikMasked",
        header: "NIK",
        cell: ({ row }: { row: any }) => {
          const original = row.original;
          const mayDecrypt = canDecryptNik === null ? null : canDecryptNik;
          return (
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm text-slate-700">
                {original.nikMasked ?? "-"}
              </span>
              {mayDecrypt === null ? (
              {mayDecrypt ? (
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
                  title="Tidak memiliki izin dekripsi NIK"
                >
                  Lihat NIK
                </Button>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "namaLengkap",
        header: "Nama Lengkap",
        cell: ({ row }: { row: any }) => (
          <span className="font-medium text-slate-900">
            {row.original.namaLengkap}
          </span>
        ),
      },
      {
        accessorKey: "jenisKelamin",
        header: "Jenis Kelamin",
        cell: ({ row }: { row: any }) => (
          <Badge
            variant={
              row.original.jenisKelamin === "LAKI_LAKI" ? "blue" : "pink"
            }
          >
            {row.original.jenisKelamin === "LAKI_LAKI" ? "Laki-Laki" : "Perempuan"}
          </Badge>
        ),
      },
      {
        accessorKey: "statusHidup",
        header: "Status",
        cell: ({ row }: { row: any }) => {
          const status = row.original.statusHidup;
          const variant =
            status === "HIDUP"
              ? "green"
              : status === "MENINGGAL"
              ? "red"
              : "yellow";
          return <Badge variant={variant}>{status}</Badge>;
        },
      },
      {
        accessorKey: "suku",
        header: "Suku",
        cell: ({ row }: { row: any }) => (
          <span className="text-sm text-slate-600">
            {row.original.suku ?? "-"}
          </span>
        ),
      },
      {
        accessorKey: "wilayah",
        header: "Wilayah",
        cell: ({ row }: { row: any }) => {
          const original = row.original;
          const parts = [
            original.subWilayahId ? subWilayahMap[original.subWilayahId] : null,
            original.rtId ? `RT ${rtMap[original.rtId] ?? "-"}` : null,
          ].filter(Boolean);
          return (
            <span className="text-sm text-slate-600">
              {parts.join(" • ") || "-"}
            </span>
          );
        },
      },
      {
        accessorKey: "createdAt",
        header: "Daftar",
        cell: ({ row }: { row: any }) => {
          const d = new Date(row.original.createdAt);
          return d.toLocaleDateString("id-ID");
        },
      },
      {
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        enableFiltering: false,
        cell: ({ row }: { row: any }) => {
          const original = row.original;
          return (
            <div className="flex items-center gap-1">
              {canUpdate === null || canUpdate ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={canUpdate === false}
                  onClick={() => {
                    setEditData(original);
                    setOpenForm(true);
                  }}
                  title="Edit penduduk"
                >
                  <Edit2 className="w-3 h-3" />
                </Button>
              ) : null}
              {canDelete === null || canDelete ? (
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={canDelete === false}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Hapus data penduduk ${original.namaLengkap}?`
                      )
                    ) {
                      deletePenduduk(original.id).then(() => {
                        toast({ title: "Berhasil", description: "Penduduk dihapus." });
                        fetchData();
                      });
                    }
                  }}
                  title="Hapus penduduk"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [
      canUpdate,
      canDelete,
      options.subWilayah,
      options.rt,
      subWilayahMap,
      rtMap,
    ]
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      sorting,
      columnFilters: [],
      pageIndex,
      pageSize,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: () => {},
    onPageChange: setPageIndex,
    onPageSizeChange: setPageSize,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
  });

  const handleImportSuccess = () => {
    setOpenImport(false);
    fetchData();
    router.refresh();
  };

  const handleExportSuccess = () => {
    setOpenExport(false);
  };

  const handleFormSuccess = () => {
    setOpenForm(false);
    setEditData(null);
    fetchData();
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {canCreate === null || canCreate ? (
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
            onValueChange={(v) => {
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
            onValueChange={(v) => {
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
            onValueChange={(v) => {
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

          </Select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <ScrollArea className="max-h-[60vh]">
            <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : (
                        <div className="flex items-center gap-2 cursor-pointer" onClick={header.column.getToggleSortingHandler()}>
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {header.column.getCanSort() ? (
                            <span className="ml-1 text-xs text-slate-400">
                              {header.column.getIsSorted() === "asc" ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ChevronDown className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3 opacity-50" />
                              )}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-slate-500">
                    Tidak ada data penduduk.
                  </TableCell>
                </TableRow>
              )}
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-slate-50">
                  {row.getVisibleCells().map((cell) => (

function ChevronUp(props: { className?: string }) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="18 18 12 6 6 18" />
    </svg>
  );
}

function ChevronDown(props: { className?: string }) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 6 12 18 18 6" />
    </svg>
  );
}

function UploadIcon(props: { className?: string }) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="21 15 4 15 9 5 4 15" />
      <path d="M9 5L4 15" />
      <path d="M21 15V10" />
      <path d="M10.5 21H3.5" />
    </svg>
  );
}

function DownloadIcon(props: { className?: string }) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="21 9 4 9 19 4" />
      <path d="M4 9V14" />
      <path d="M10.5 3H3.5" />
    </svg>
  );
}
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            Menampilkan {data.length} dari {total} data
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

      <Toaster />
    </div>
  );
}
} from "@/app/(kependudukan)/penduduk/actions";
import { maskNik } from "@/lib/crypto";
import { CanI } from "@/components/ui/CanI";
import { PERMISSION } from "@/lib/rbac";
import { Toaster } from "@/components/ui/sonner";

interface DataGridPendudukProps {
  tenantId: string;
  initialParams?: {
    q?: string;
    subWilayahId?: string;
    suku?: string;
    statusHidup?: string;
  };
}

export function DataGridPenduduk({
  tenantId,
  initialParams,
}: DataGridPendudukProps) {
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
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [viewingNik, setViewingNik] = useState<{
    pendudukId: string;
    nikUtuh: string | null;
    error: string | null;
  } | null>(null);