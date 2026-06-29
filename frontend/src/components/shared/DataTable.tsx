import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronLeft, ChevronRight, PackageOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DataTableProps<TData> {
  columns: ColumnDef<TData>[];
  data: TData[];
  isLoading?: boolean;
  emptyText?: string;
  pagination?: {
    state: PaginationState;
    totalPages: number;
    onChange: (state: PaginationState) => void;
  };
  sorting?: {
    state: SortingState;
    onChange: (state: SortingState) => void;
  };
  className?: string;
}

export function DataTable<TData>({
  columns,
  data,
  isLoading,
  emptyText = 'Tidak ada data',
  pagination,
  sorting,
  className,
}: DataTableProps<TData>) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: !!pagination,
    manualSorting: !!sorting,
    state: {
      ...(pagination && { pagination: pagination.state }),
      ...(sorting && { sorting: sorting.state }),
    },
    onPaginationChange: pagination
      ? (updater) => {
          const next = typeof updater === 'function' ? updater(pagination.state) : updater;
          pagination.onChange(next);
        }
      : undefined,
    onSortingChange: sorting
      ? (updater) => {
          const next = typeof updater === 'function' ? updater(sorting.state) : updater;
          sorting.onChange(next as SortingState);
        }
      : undefined,
    pageCount: pagination?.totalPages ?? -1,
  });

  const isEmpty = !isLoading && table.getRowModel().rows.length === 0;

  return (
    <div className={cn('flex flex-col min-h-0 gap-3', className)}>
      <div className="flex-1 min-h-0 rounded-xl border overflow-auto bg-background">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="bg-muted/40 hover:bg-muted/40">
                {hg.headers.map((header) => (
                  <TableHead key={header.id} className="font-semibold text-foreground/70 text-xs uppercase tracking-wide">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className={cn('h-4', j === 0 ? 'w-32' : 'w-full')} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : isEmpty ? (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                    <div className="rounded-full bg-muted p-3">
                      <PackageOpen className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">{emptyText}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && !isEmpty && (
        <div className="flex items-center justify-between px-1">
          <p className="text-sm text-muted-foreground">
            Halaman <span className="font-medium text-foreground">{pagination.state.pageIndex + 1}</span> dari{' '}
            <span className="font-medium text-foreground">{pagination.totalPages}</span>
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
