import { useState, useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { ColumnDef } from '@tanstack/react-table';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { StockStatusBadge } from '@/components/shared/StatusBadge';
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
import {
  useIngredients,
  useCreateIngredient,
  useUpdateIngredient,
  useAdjustStock,
  useDeleteIngredient,
} from '@/hooks/useStock';
import { useDebounce } from '@/hooks/useDebounce';
import { useAuthStore } from '@/stores/auth.store';
import { wsClient } from '@/lib/websocket';
import type { Ingredient, Stock } from '@/types';
import { Plus, Pencil, Trash2, Search, ArrowUpDown, TrendingUp, TrendingDown } from 'lucide-react';

type IngredientWithStock = Ingredient & { stock: Stock | null };

const ingredientSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  unit: z.string().min(1, 'Satuan wajib diisi'),
  initialQuantity: z.number({ error: 'Harus angka' }).min(0).optional(),
  minQuantity: z.number({ error: 'Harus angka' }).min(0).optional(),
});

const adjustSchema = z.object({
  type: z.enum(['MASUK', 'KELUAR']),
  quantity: z.number({ error: 'Harus angka' }).positive('Jumlah harus lebih dari 0'),
  note: z.string().optional(),
});

type IngredientForm = z.infer<typeof ingredientSchema>;
type AdjustForm = z.infer<typeof adjustSchema>;

export function StockPage() {
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<IngredientWithStock | null>(null);
  const [adjustItem, setAdjustItem] = useState<IngredientWithStock | null>(null);
  const [deleteItem, setDeleteItem] = useState<IngredientWithStock | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const qc = useQueryClient();
  const { accessToken } = useAuthStore();

  const onStockAlert = useCallback(
    (raw: unknown) => {
      const d = raw as { ingredientName: string; status: string };
      const label = d.status === 'HABIS' ? 'Stok habis' : 'Stok menipis';
      toast.warning(`${label}: ${d.ingredientName}`, { duration: 5000 });
      void qc.invalidateQueries({ queryKey: ['ingredients'] });
    },
    [qc]
  );

  useEffect(() => {
    if (!accessToken) return;
    wsClient.connect('kasir', accessToken);
    wsClient.on('STOCK_ALERT', onStockAlert);
    return () => {
      wsClient.off('STOCK_ALERT', onStockAlert);
    };
  }, [accessToken, onStockAlert]);

  const { data: ingredients = [], isLoading } = useIngredients(debouncedSearch || undefined);
  const createMutation = useCreateIngredient();
  const updateMutation = useUpdateIngredient();
  const adjustMutation = useAdjustStock();
  const deleteMutation = useDeleteIngredient();

  const ingredientForm = useForm<IngredientForm>({ resolver: zodResolver(ingredientSchema) });
  const adjustForm = useForm<AdjustForm>({
    resolver: zodResolver(adjustSchema),
    defaultValues: { type: 'MASUK', quantity: 1 },
  });
  const adjustType = useWatch({ control: adjustForm.control, name: 'type' });

  const openCreate = () => {
    ingredientForm.reset({ name: '', unit: '', initialQuantity: 0, minQuantity: 5 });
    setCreateOpen(true);
  };

  const openEdit = (item: IngredientWithStock) => {
    ingredientForm.reset({ name: item.name, unit: item.unit, minQuantity: item.stock?.minQuantity ?? 5 });
    setEditItem(item);
  };

  const openAdjust = (item: IngredientWithStock) => {
    adjustForm.reset({ type: 'MASUK', quantity: 1, note: '' });
    setAdjustItem(item);
  };

  const onSubmitCreate = (data: IngredientForm) =>
    createMutation.mutate(data, { onSuccess: () => setCreateOpen(false) });

  const onSubmitEdit = (data: IngredientForm) => {
    if (!editItem) return;
    updateMutation.mutate(
      { id: editItem.id, name: data.name, unit: data.unit, minQuantity: data.minQuantity },
      { onSuccess: () => setEditItem(null) }
    );
  };

  const onSubmitAdjust = (data: AdjustForm) => {
    if (!adjustItem) return;
    adjustMutation.mutate(
      { id: adjustItem.id, ...data },
      { onSuccess: () => setAdjustItem(null) }
    );
  };

  const columns: ColumnDef<IngredientWithStock>[] = [
    {
      accessorKey: 'name',
      header: 'Bahan',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-sm">{row.original.name}</p>
          <p className="text-xs text-muted-foreground">{row.original.unit}</p>
        </div>
      ),
    },
    {
      header: 'Stok',
      cell: ({ row }) => {
        const stock = row.original.stock;
        const qty = stock?.quantity ?? 0;
        const min = stock?.minQuantity ?? 0;
        const pct = min > 0 ? Math.min((qty / min) * 100, 200) : 100;
        const isLow = pct < 100;

        return (
          <div className="space-y-1.5 min-w-24">
            <div className="flex items-baseline gap-1">
              <span className={`text-sm font-semibold ${isLow ? 'text-red-600' : ''}`}>
                {qty}
              </span>
              <span className="text-xs text-muted-foreground">{row.original.unit}</span>
            </div>
            <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  pct < 50 ? 'bg-red-500' : pct < 100 ? 'bg-amber-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(pct / 2, 100)}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      header: 'Min. Stok',
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.stock?.minQuantity ?? '-'} {row.original.unit}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: ({ row }) =>
        row.original.stock ? (
          <StockStatusBadge status={row.original.stock.status} />
        ) : (
          <span className="text-xs text-muted-foreground">Belum ada stok</span>
        ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1 justify-end">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1 px-2"
            onClick={() => openAdjust(row.original)}
          >
            <ArrowUpDown className="h-3 w-3" />
            Sesuaikan
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(row.original)}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:bg-destructive/10"
            onClick={() => setDeleteItem(row.original)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="h-full flex flex-col gap-6">
      <PageHeader
        title="Kelola Stok"
        description={`${ingredients.length} bahan terdaftar`}
        action={
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Tambah Bahan
          </Button>
        }
      />

      <div className="relative max-w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Cari bahan..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <DataTable
        columns={columns}
        data={ingredients}
        isLoading={isLoading}
        emptyText="Belum ada bahan terdaftar"
        className="flex-1 min-h-0"
      />

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Bahan Baru</DialogTitle>
          </DialogHeader>
          <form onSubmit={ingredientForm.handleSubmit(onSubmitCreate)} className="space-y-4 pt-1">
            <Field label="Nama Bahan" error={ingredientForm.formState.errors.name?.message}>
              <Input {...ingredientForm.register('name')} placeholder="Contoh: Kopi Arabika" />
            </Field>
            <Field label="Satuan" error={ingredientForm.formState.errors.unit?.message}>
              <Input {...ingredientForm.register('unit')} placeholder="kg / liter / pcs" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Stok Awal" error={ingredientForm.formState.errors.initialQuantity?.message}>
                <Input type="number" step="0.001" {...ingredientForm.register('initialQuantity', { valueAsNumber: true })} />
              </Field>
              <Field label="Batas Min. Stok" error={ingredientForm.formState.errors.minQuantity?.message}>
                <Input type="number" step="0.001" {...ingredientForm.register('minQuantity', { valueAsNumber: true })} />
              </Field>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
              <Button type="submit" disabled={createMutation.isPending}>Tambah</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editItem} onOpenChange={(open) => !open && setEditItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Bahan</DialogTitle>
          </DialogHeader>
          <form onSubmit={ingredientForm.handleSubmit(onSubmitEdit)} className="space-y-4 pt-1">
            <Field label="Nama Bahan" error={ingredientForm.formState.errors.name?.message}>
              <Input {...ingredientForm.register('name')} />
            </Field>
            <Field label="Satuan" error={ingredientForm.formState.errors.unit?.message}>
              <Input {...ingredientForm.register('unit')} />
            </Field>
            <Field label="Batas Min. Stok" error={ingredientForm.formState.errors.minQuantity?.message}>
              <Input type="number" step="0.001" {...ingredientForm.register('minQuantity', { valueAsNumber: true })} />
            </Field>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditItem(null)}>Batal</Button>
              <Button type="submit" disabled={updateMutation.isPending}>Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Adjust Dialog */}
      <Dialog open={!!adjustItem} onOpenChange={(open) => !open && setAdjustItem(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Sesuaikan Stok</DialogTitle>
          </DialogHeader>
          {adjustItem && (
            <div className="mb-1 rounded-lg bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Bahan</p>
              <p className="font-semibold">{adjustItem.name}</p>
              <p className="text-sm text-muted-foreground">
                Stok saat ini: <span className="font-medium text-foreground">{adjustItem.stock?.quantity ?? 0} {adjustItem.unit}</span>
              </p>
            </div>
          )}
          <form onSubmit={adjustForm.handleSubmit(onSubmitAdjust)} className="space-y-4 pt-1">
            <Field label="Tipe Penyesuaian">
              <div className="grid grid-cols-2 gap-2">
                {(['MASUK', 'KELUAR'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => adjustForm.setValue('type', t)}
                    className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 text-sm font-medium transition-colors ${
                      adjustType === t
                        ? t === 'MASUK'
                          ? 'border-green-500 bg-green-50 text-green-700'
                          : 'border-red-400 bg-red-50 text-red-700'
                        : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    {t === 'MASUK'
                      ? <><TrendingUp className="h-4 w-4" /> Masuk</>
                      : <><TrendingDown className="h-4 w-4" /> Keluar</>
                    }
                  </button>
                ))}
              </div>
            </Field>
            <Field label={`Jumlah (${adjustItem?.unit ?? ''})`} error={adjustForm.formState.errors.quantity?.message}>
              <Input type="number" step="0.001" {...adjustForm.register('quantity', { valueAsNumber: true })} />
            </Field>
            <Field label="Catatan (opsional)">
              <Input {...adjustForm.register('note')} placeholder="Opsional..." />
            </Field>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAdjustItem(null)}>Batal</Button>
              <Button type="submit" disabled={adjustMutation.isPending}>Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteItem}
        onOpenChange={(open) => !open && setDeleteItem(null)}
        title="Hapus Bahan"
        description={`"${deleteItem?.name}" akan dihapus beserta data stoknya. Lanjutkan?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteItem) {
            deleteMutation.mutate(deleteItem.id, { onSuccess: () => setDeleteItem(null) });
          }
        }}
      />
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
