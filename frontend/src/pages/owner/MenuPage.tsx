import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { ColumnDef } from '@tanstack/react-table';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useMenus, useCreateMenu, useUpdateMenu, useDeleteMenu } from '@/hooks/useMenu';
import { useCategories } from '@/hooks/useCategory';
import { useDebounce } from '@/hooks/useDebounce';
import type { Menu } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { getMenuImage } from '@/lib/menu-images';
import { Plus, Pencil, Trash2, Search, UtensilsCrossed } from 'lucide-react';

const menuSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  categoryId: z.string().min(1, 'Kategori wajib dipilih'),
  description: z.string().optional(),
  basePrice: z.number({ error: 'Harga wajib diisi' }).positive('Harga harus lebih dari 0'),
  isAvailable: z.boolean(),
});

type MenuForm = z.infer<typeof menuSchema>;

export function MenuPage() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMenu, setEditMenu] = useState<Menu | null>(null);
  const [deleteMenu, setDeleteMenu] = useState<Menu | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data: menus = [], isLoading } = useMenus({
    search: debouncedSearch || undefined,
    categoryId: categoryFilter || undefined,
  });
  const { data: categories = [] } = useCategories();
  const createMutation = useCreateMenu();
  const updateMutation = useUpdateMenu();
  const deleteMutation = useDeleteMenu();

  const form = useForm<MenuForm>({
    resolver: zodResolver(menuSchema),
    defaultValues: { name: '', categoryId: '', description: '', basePrice: 0, isAvailable: true },
  });
  const watchedCategoryId = useWatch({ control: form.control, name: 'categoryId' });
  const watchedIsAvailable = useWatch({ control: form.control, name: 'isAvailable' });

  const openCreate = () => {
    form.reset({ name: '', categoryId: '', description: '', basePrice: 0, isAvailable: true });
    setEditMenu(null);
    setDialogOpen(true);
  };

  const openEdit = (menu: Menu) => {
    form.reset({
      name: menu.name,
      categoryId: menu.categoryId,
      description: menu.description ?? '',
      basePrice: menu.basePrice,
      isAvailable: menu.isAvailable,
    });
    setEditMenu(menu);
    setDialogOpen(true);
  };

  const onSubmit = (data: MenuForm) => {
    if (editMenu) {
      updateMutation.mutate({ id: editMenu.id, ...data }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createMutation.mutate(data, { onSuccess: () => setDialogOpen(false) });
    }
  };

  const columns: ColumnDef<Menu>[] = [
    {
      accessorKey: 'name',
      header: 'Menu',
      cell: ({ row }) => {
        const menu = row.original;
        const img = getMenuImage(menu);
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted overflow-hidden">
              {img
                ? <img src={img} alt={menu.name} className="h-9 w-9 object-cover" />
                : <UtensilsCrossed className="h-4 w-4 text-muted-foreground" />
              }
            </div>
            <div className="min-w-0 max-w-xs">
              <p className="font-medium text-sm truncate">{menu.name}</p>
              {menu.description && (
                <p className="text-xs text-muted-foreground truncate">{menu.description}</p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'category',
      header: 'Kategori',
      cell: ({ row }) => (
        <Badge variant="outline" className="font-normal">{row.original.category.name}</Badge>
      ),
    },
    {
      accessorKey: 'basePrice',
      header: 'Harga',
      cell: ({ row }) => {
        const { basePrice, variants } = row.original;
        const activeVariants = variants.filter((v) => v.isActive);
        if (activeVariants.length > 0) {
          const prices = activeVariants.map((v) => v.price);
          const min = Math.min(...prices);
          const max = Math.max(...prices);
          return (
            <span className="text-sm font-medium">
              {min === max ? formatCurrency(min) : `${formatCurrency(min)} – ${formatCurrency(max)}`}
            </span>
          );
        }
        return <span className="text-sm font-medium">{formatCurrency(basePrice)}</span>;
      },
    },
    {
      accessorKey: 'isAvailable',
      header: 'Status',
      cell: ({ row }) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
          row.original.isAvailable
            ? 'bg-green-50 text-green-700 border-green-200'
            : 'bg-slate-100 text-slate-500 border-slate-200'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${row.original.isAvailable ? 'bg-green-500' : 'bg-slate-400'}`} />
          {row.original.isAvailable ? 'Tersedia' : 'Nonaktif'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1 justify-end">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(row.original)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => setDeleteMenu(row.original)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="h-full flex flex-col gap-6">
      <PageHeader
        title="Kelola Menu"
        description={`${menus.length} menu terdaftar`}
        action={
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Tambah Menu
          </Button>
        }
      />

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Cari menu..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={categoryFilter}
          onValueChange={(v) => setCategoryFilter(v ?? '')}
          items={[{ value: '', label: 'Semua kategori' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Semua kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Semua kategori</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={menus}
        isLoading={isLoading}
        emptyText="Belum ada menu. Tambahkan menu pertama kamu!"
        className="flex-1 min-h-0"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen} modal={false}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editMenu ? 'Edit Menu' : 'Tambah Menu Baru'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-1">
            <Field label="Nama Menu" error={form.formState.errors.name?.message}>
              <Input {...form.register('name')} placeholder="Contoh: Es Kopi Susu" />
            </Field>

            <Field label="Kategori" error={form.formState.errors.categoryId?.message}>
              <Select
                value={watchedCategoryId}
                onValueChange={(v) => form.setValue('categoryId', v ?? '')}
                items={categories.map((c) => ({ value: c.id, label: c.name }))}
              >
                <SelectTrigger><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field label="Deskripsi (opsional)">
              <Textarea {...form.register('description')} rows={2} placeholder="Deskripsi singkat menu..." className="resize-none" />
            </Field>

            <Field label="Harga Dasar (Rp)" error={form.formState.errors.basePrice?.message}>
              <Input
                type="number"
                {...form.register('basePrice', { valueAsNumber: true })}
                placeholder="0"
              />
            </Field>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Tersedia</p>
                <p className="text-xs text-muted-foreground">Menu ditampilkan ke pelanggan</p>
              </div>
              <Switch
                checked={watchedIsAvailable}
                onCheckedChange={(v) => form.setValue('isAvailable', v)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editMenu ? 'Simpan Perubahan' : 'Tambah Menu'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteMenu}
        onOpenChange={(open) => !open && setDeleteMenu(null)}
        title="Hapus Menu"
        description={`Menu "${deleteMenu?.name}" akan dihapus permanen. Lanjutkan?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteMenu) {
            deleteMutation.mutate(deleteMenu.id, { onSuccess: () => setDeleteMenu(null) });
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
