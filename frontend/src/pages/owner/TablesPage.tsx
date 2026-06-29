import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useTables, useCreateTable, useUpdateTableStatus, useDeleteTable } from '@/hooks/useTable';
import type { Table } from '@/types';
import { toast } from 'sonner';
import { Plus, Trash2, RefreshCw, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const tableSchema = z.object({
  number: z
    .number({ error: 'Nomor meja wajib diisi' })
    .int('Harus bilangan bulat')
    .positive('Nomor meja harus lebih dari 0'),
});

type TableForm = z.infer<typeof tableSchema>;

export function TablesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTable, setDeleteTable] = useState<Table | null>(null);

  const { data: tables = [], isLoading } = useTables();
  const createMutation = useCreateTable();
  const updateStatus = useUpdateTableStatus();
  const deleteMutation = useDeleteTable();

  const form = useForm<TableForm>({
    resolver: zodResolver(tableSchema),
    defaultValues: { number: undefined },
  });

  const onSubmit = (data: TableForm) => {
    const exists = tables.some((t) => t.number === data.number);
    if (exists) {
      form.setError('number', { message: `Meja ${data.number} sudah ada` });
      return;
    }
    createMutation.mutate(
      { number: data.number },
      {
        onSuccess: () => {
          toast.success(`Meja ${data.number} berhasil ditambahkan`);
          setDialogOpen(false);
          form.reset();
        },
        onError: () => toast.error('Gagal menambahkan meja'),
      }
    );
  };

  const handleResetStatus = (table: Table) => {
    updateStatus.mutate(
      { id: table.id, status: 'TERSEDIA' },
      {
        onSuccess: () => toast.success(`Status Meja ${table.number} direset ke Tersedia`),
        onError: () => toast.error('Gagal mereset status meja'),
      }
    );
  };

  return (
    <div className="space-y-6 overflow-y-auto h-full">
      <PageHeader
        title="Kelola Meja"
        description={`${tables.length} meja terdaftar`}
        action={
          <Button onClick={() => setDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Tambah Meja
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-background p-5 animate-pulse">
              <div className="h-8 w-20 bg-muted rounded mb-3" />
              <div className="h-4 w-16 bg-muted rounded" />
            </div>
          ))}
        </div>
      ) : tables.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-muted mb-4">
            <svg className="h-7 w-7 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="1.5" />
              <path d="M3 9h18M9 21V9" strokeWidth="1.5" />
            </svg>
          </div>
          <p className="font-medium text-foreground">Belum ada meja</p>
          <p className="text-sm mt-1">Tambahkan meja pertama untuk mulai menerima pesanan</p>
          {/* <Button className="mt-4 gap-2" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Tambah Meja
          </Button> */}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {tables
            .slice()
            .sort((a, b) => a.number - b.number)
            .map((table) => {
              const isTerisi = table.status === 'TERISI';
              return (
                <div
                  key={table.id}
                  className={cn(
                    'rounded-xl border bg-background p-5 space-y-4 transition-shadow hover:shadow-sm',
                    isTerisi && 'border-amber-300 bg-amber-50/40'
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-2xl font-bold tracking-tight">
                        Meja {table.number}
                      </p>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium border',
                          isTerisi
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-green-50 text-green-700 border-green-200'
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isTerisi ? 'bg-amber-500' : 'bg-green-500'
                          )}
                        />
                        {isTerisi ? 'Terisi' : 'Tersedia'}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {isTerisi && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-8 text-xs gap-1.5"
                        disabled={updateStatus.isPending}
                        onClick={() => handleResetStatus(table)}
                      >
                        <RefreshCw className="h-3 w-3" />
                        Reset
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(
                        'h-8 text-xs gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30',
                        !isTerisi && 'flex-1'
                      )}
                      disabled={deleteMutation.isPending}
                      onClick={() => setDeleteTable(table)}
                    >
                      <Trash2 className="h-3 w-3" />
                      Hapus
                    </Button>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Tambah Meja Baru</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Nomor Meja</Label>
              <Input
                type="number"
                min={1}
                placeholder="Contoh: 1"
                {...form.register('number', { valueAsNumber: true })}
              />
              {form.formState.errors.number && (
                <p className="text-xs text-destructive">{form.formState.errors.number.message}</p>
              )}
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Tambah Meja
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTable}
        onOpenChange={(open) => !open && setDeleteTable(null)}
        title="Hapus Meja"
        description={`Meja ${deleteTable?.number} akan dihapus permanen. Lanjutkan?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTable) {
            deleteMutation.mutate(deleteTable.id, {
              onSuccess: () => {
                toast.success(`Meja ${deleteTable.number} berhasil dihapus`);
                setDeleteTable(null);
              },
              onError: () => toast.error('Gagal menghapus meja'),
            });
          }
        }}
      />
    </div>
  );
}
