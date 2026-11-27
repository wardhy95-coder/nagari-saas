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

  const columns: ColumnDef<any>[] = useMemo(
    () => [
      {
        accessorKey: "nikMasked",
        header: "NIK",
        cell: ({ row }: { row: any }) => {
          const original = row.original;
          return (
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm text-slate-700">
                {original.nikMasked ?? "-"}
              </span>
              {viewingNik?.pendudukId === original.id && viewingNik?.nikUtuh ? (
                <>
                  <span className="ml-2 text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded">
                    {viewingNik.nikUtuh}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewingNik(null);
                    }}
                  >
                    Tutup
                  </Button>
                </>
              ) : (
                <CanI
                  I={PERMISSION.PENDUDUK_DECRYPT_NIK}
                  a="lihat NIK utuh"
                  fallback={
                    <Button
                      variant="outline"
                      size="sm"
                      disabled
                      className="opacity-50 cursor-not-allowed"
                    >
                      Lihat NIK
                    </Button>
                  }
                >
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleViewNik(original.id, original.namaLengkap)
                    }
                  >
                    <Eye className="w-3 h-3 mr-1" /> Lihat NIK
                  </Button>
                </CanI>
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
          <Badge variant={row.original.jenisKelamin === "LAKI_LAKI" ? "blue" : "pink"}>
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
            status === "HIDUP" ? "green" : status === "MENINGGAL" ? "red" : "yellow";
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
        accessorKey: "createdAt",
        header: "Daftar",
        cell: ({ row }: { row: any }) => {
          const d = new Date(row.original.createdAt);
          return d.toLocaleDateString("id-ID");
        },
      },
    ],
    []
  );
  Upload,
  Eye,
  EyeOff,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getPendudukList,
  viewNikFull,

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      sorting,
      columnFilters,
      pageIndex,
      pageSize,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onPageChange: setPageIndex,
    onPageSizeChange: setPageSize,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
  });

  const handleViewNik = async (pendudukId: string, namaLengkap: string) => {
    setViewingNik({ pendudukId, nikUtuh: null, error: null });
    try {
      const res = await viewNikFull(tenantId, pendudukId);
      setViewingNik({ pendudukId, nikUtuh: res.nikUtuh, error: null });
    } catch (err: any) {
      setViewingNik({ pendudukId, nikUtuh: null, error: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" /> Tambah Penduduk
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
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
            value={statusHidupFilter}
            onValueChange={(v) => {
              setStatusHidupFilter(v);
              setPageIndex(0);
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Semua</SelectItem>
              <SelectItem value="HIDUP">Hidup</SelectItem>
              <SelectItem value="MENINGGAL">Meninggal</SelectItem>
              <SelectItem value="PINDAH">Pindah</SelectItem>
            </SelectContent>
          </Select>

          <Button
            onClick={() => {
              setSearchQuery("");
              setSubWilayahFilter("");
              setSukuFilter("");
              setStatusHidupFilter("");
              setPageIndex(0);
            }}
            variant="outline"
            size="sm"
          >
            <Filter className="w-4 h-4 mr-2" /> Reset
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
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
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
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

      {viewingNik && viewingNik.error && (
        <div className="p-4 rounded-lg bg-red-50 text-red-700 text-sm border border-red-100">
          {viewingNik.error}
        </div>
      )}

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