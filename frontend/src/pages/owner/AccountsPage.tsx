import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAccounts, useCreateAccount, useUpdateAccount, useDeleteAccount } from '@/hooks/useAccount';
import { useDebounce } from '@/hooks/useDebounce';
import type { User } from '@/types';
import { Plus, Pencil, Trash2, Search, Eye, EyeOff } from 'lucide-react';
import { useState as useLocalState } from 'react';

const createSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  phone: z.string().min(10, 'Nomor HP minimal 10 digit'),
  username: z.string().min(3, 'Username minimal 3 karakter'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

const editSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  phone: z.string().min(10, 'Nomor HP minimal 10 digit'),
  username: z.string().min(3, 'Username minimal 3 karakter'),
  password: z.string().optional(),
  isActive: z.boolean(),
});

type CreateForm = z.infer<typeof createSchema>;
type EditForm = z.infer<typeof editSchema>;

export function AccountsPage() {
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [showPassword, setShowPassword] = useLocalState(false);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useAccounts({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch || undefined,
  });

  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const deleteMutation = useDeleteAccount();

  const createForm = useForm<CreateForm>({ resolver: zodResolver(createSchema) });
  const editForm = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', phone: '', username: '', password: '', isActive: true },
  });
  const editIsActive = useWatch({ control: editForm.control, name: 'isActive' });

  const openCreate = () => {
    createForm.reset();
    setEditUser(null);
    setShowPassword(false);
    setDialogOpen(true);
  };

  const openEdit = (user: User) => {
    editForm.reset({ name: user.name, phone: user.phone, username: '', password: '', isActive: user.isActive });
    setEditUser(user);
    setShowPassword(false);
    setDialogOpen(true);
  };

  const onSubmitCreate = (data: CreateForm) =>
    createMutation.mutate(data, { onSuccess: () => setDialogOpen(false) });

  const onSubmitEdit = (data: EditForm) => {
    if (!editUser) return;
    updateMutation.mutate(
      { id: editUser.id, name: data.name, phone: data.phone, isActive: data.isActive, ...(data.password ? { password: data.password } : {}) },
      { onSuccess: () => setDialogOpen(false) }
    );
  };

  const columns: ColumnDef<User>[] = [
    {
      accessorKey: 'name',
      header: 'Kasir',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
              {row.original.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-sm">{row.original.name}</p>
            <p className="text-xs text-muted-foreground">{row.original.phone}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      cell: ({ row }) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
          row.original.isActive
            ? 'bg-green-50 text-green-700 border-green-200'
            : 'bg-slate-100 text-slate-500 border-slate-200'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${row.original.isActive ? 'bg-green-500' : 'bg-slate-400'}`} />
          {row.original.isActive ? 'Aktif' : 'Nonaktif'}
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
            onClick={() => setDeleteUser(row.original)}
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
        title="Kelola Akun Kasir"
        description={`${data?.data?.length ?? 0} kasir terdaftar`}
        action={
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Tambah Kasir
          </Button>
        }
      />

      <div className="relative max-w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Cari kasir..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        emptyText="Belum ada akun kasir terdaftar"
        className="flex-1 min-h-0"
        pagination={{
          state: pagination,
          totalPages: data?.totalPages ?? 1,
          onChange: setPagination,
        }}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editUser ? 'Edit Akun Kasir' : 'Tambah Akun Kasir'}</DialogTitle>
          </DialogHeader>

          {editUser ? (
            <form onSubmit={editForm.handleSubmit(onSubmitEdit)} className="space-y-4 pt-1">
              <Field label="Nama" error={editForm.formState.errors.name?.message}>
                <Input {...editForm.register('name')} placeholder="Nama kasir" />
              </Field>
              <Field label="No. HP" error={editForm.formState.errors.phone?.message}>
                <Input {...editForm.register('phone')} placeholder="08xxxxxxxxxx" />
              </Field>
              <Field label="Password Baru (opsional)" error={editForm.formState.errors.password?.message}>
                <div className="relative">
                  <Input type={showPassword ? 'text' : 'password'} {...editForm.register('password')} placeholder="Kosongkan jika tidak diubah" className="pr-9" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Akun Aktif</p>
                  <p className="text-xs text-muted-foreground">Kasir dapat login ke sistem</p>
                </div>
                <Switch
                  checked={editIsActive}
                  onCheckedChange={(v) => editForm.setValue('isActive', v)}
                />
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
                <Button type="submit" disabled={updateMutation.isPending}>Simpan Perubahan</Button>
              </DialogFooter>
            </form>
          ) : (
            <form onSubmit={createForm.handleSubmit(onSubmitCreate)} className="space-y-4 pt-1">
              <Field label="Nama" error={createForm.formState.errors.name?.message}>
                <Input {...createForm.register('name')} placeholder="Nama kasir" />
              </Field>
              <Field label="No. HP" error={createForm.formState.errors.phone?.message}>
                <Input {...createForm.register('phone')} placeholder="08xxxxxxxxxx" />
              </Field>
              <Field label="Username" error={createForm.formState.errors.username?.message}>
                <Input {...createForm.register('username')} placeholder="Minimal 3 karakter" />
              </Field>
              <Field label="Password" error={createForm.formState.errors.password?.message}>
                <div className="relative">
                  <Input type={showPassword ? 'text' : 'password'} {...createForm.register('password')} placeholder="Minimal 6 karakter" className="pr-9" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
                <Button type="submit" disabled={createMutation.isPending}>Tambah Kasir</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteUser}
        onOpenChange={(open) => !open && setDeleteUser(null)}
        title="Hapus Akun Kasir"
        description={`Akun "${deleteUser?.name}" akan dihapus permanen. Lanjutkan?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteUser) {
            deleteMutation.mutate(deleteUser.id, { onSuccess: () => setDeleteUser(null) });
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
