import { useState } from "react";
import { useForm, useWatch, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  usePromos,
  useCreatePromo,
  useUpdatePromo,
  useDeletePromo,
} from "@/hooks/usePromo";
import { useCategories } from "@/hooks/useCategory";
import { useMenus } from "@/hooks/useMenu";
import type { Promo } from "@/types";
import {
  Plus,
  Pencil,
  Trash2,
  Tag,
  Percent,
  BadgeDollarSign,
  UtensilsCrossed,
  LayoutGrid,
  Bookmark,
  Calendar,
  Users,
  Infinity as InfinityIcon,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAYS_FULL = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

const promoSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  description: z.string().optional(),
  code: z.string().min(3).max(30).optional().or(z.literal("")),
  type: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
  value: z.coerce.number().positive("Nilai harus lebih dari 0"),
  minOrder: z.coerce.number().nonnegative().optional(),
  maxDiscount: z.coerce.number().positive().optional(),
  scope: z.enum(["ALL", "CATEGORY", "MENU"]),
  categoryId: z.string().optional(),
  menuId: z.string().optional(),
  nameStartsWith: z.string().optional(),
  dayOfWeek: z.string().optional(),
  timeStart: z.string().optional(),
  timeEnd: z.string().optional(),
  startDate: z.string().min(1, "Tanggal mulai wajib diisi"),
  endDate: z.string().min(1, "Tanggal akhir wajib diisi"),
  usageLimit: z.coerce.number().int().positive().optional(),
  perCustomerLimit: z.coerce.number().int().positive().optional(),
  isActive: z.boolean(),
});

type PromoFormValues = z.infer<typeof promoSchema>;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toDatetimeLocal(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(local: string) {
  return new Date(local).toISOString();
}

// ── Section wrapper ──────────────────────────────────────────────────
function FormSection({
  icon: Icon,
  title,
  description,
  children,
  color = "default",
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  children: React.ReactNode;
  color?: "default" | "amber" | "blue" | "violet" | "emerald";
}) {
  const colorMap = {
    default: "bg-muted/60 text-muted-foreground",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className={cn("rounded-lg p-2 shrink-0", colorMap[color])}>
          <Icon className="size-4" />
        </div>
        <div>
          <p className="text-sm font-semibold">{title}</p>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="pl-9 space-y-3">{children}</div>
    </div>
  );
}

// ── Field wrapper ─────────────────────────────────────────────────────
function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-foreground">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export default function PromoPage() {
  const { data: promos = [], isLoading } = usePromos();
  const { data: categories = [] } = useCategories();
  const { data: menus = [] } = useMenus();
  const createPromo = useCreatePromo();
  const updatePromo = useUpdatePromo();
  const deletePromo = useDeletePromo();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Promo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Promo | null>(null);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const form = useForm<PromoFormValues>({
    resolver: zodResolver(promoSchema) as Resolver<PromoFormValues>,
    defaultValues: {
      type: "PERCENTAGE",
      scope: "ALL",
      isActive: true,
      name: "",
      value: 0,
      startDate: "",
      endDate: "",
    },
  });

  const scope = useWatch({ control: form.control, name: "scope" });
  const type = useWatch({ control: form.control, name: "type" });
  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedValue = useWatch({ control: form.control, name: "value" });
  const watchedIsActive = useWatch({ control: form.control, name: "isActive" });

  const openCreate = () => {
    form.reset({ type: "PERCENTAGE", scope: "ALL", isActive: true });
    setSelectedDays([]);
    setEditing(null);
    setSheetOpen(true);
  };

  const openEdit = (promo: Promo) => {
    const days = promo.dayOfWeek ? promo.dayOfWeek.split(",").map(Number) : [];
    setSelectedDays(days);
    setEditing(promo);
    form.reset({
      name: promo.name,
      description: promo.description ?? "",
      code: promo.code ?? "",
      type: promo.type,
      value: promo.value,
      minOrder: promo.minOrder ?? undefined,
      maxDiscount: promo.maxDiscount ?? undefined,
      scope: promo.scope,
      categoryId: promo.categoryId ?? "",
      menuId: promo.menuId ?? "",
      nameStartsWith: promo.nameStartsWith ?? "",
      dayOfWeek: promo.dayOfWeek ?? "",
      timeStart: promo.timeStart ?? "",
      timeEnd: promo.timeEnd ?? "",
      startDate: toDatetimeLocal(promo.startDate),
      endDate: toDatetimeLocal(promo.endDate),
      usageLimit: promo.usageLimit ?? undefined,
      perCustomerLimit: promo.perCustomerLimit ?? undefined,
      isActive: promo.isActive,
    });
    setSheetOpen(true);
  };

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const isPending = createPromo.isPending || updatePromo.isPending;

  const onSubmit = async (values: PromoFormValues) => {
    const dayOfWeek =
      selectedDays.length > 0 ? selectedDays.sort().join(",") : undefined;
    const payload = {
      ...values,
      code: values.code || undefined,
      description: values.description || undefined,
      nameStartsWith: values.nameStartsWith || undefined,
      categoryId: values.categoryId || undefined,
      menuId: values.menuId || undefined,
      timeStart: values.timeStart || undefined,
      timeEnd: values.timeEnd || undefined,
      minOrder: values.minOrder || undefined,
      maxDiscount: values.maxDiscount || undefined,
      usageLimit: values.usageLimit || undefined,
      perCustomerLimit: values.perCustomerLimit || undefined,
      dayOfWeek,
      startDate: fromDatetimeLocal(values.startDate),
      endDate: fromDatetimeLocal(values.endDate),
    };

    try {
      if (editing) {
        await updatePromo.mutateAsync({ id: editing.id, payload });
        toast.success("Promo berhasil diperbarui");
      } else {
        await createPromo.mutateAsync(
          payload as Parameters<typeof createPromo.mutateAsync>[0],
        );
        toast.success("Promo berhasil dibuat");
      }
      setSheetOpen(false);
    } catch {
      toast.error("Terjadi kesalahan, coba lagi");
    }
  };

  const columns: ColumnDef<Promo>[] = [
    {
      accessorKey: "name",
      header: "Nama Promo",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          {row.original.code ? (
            <Badge
              variant="outline"
              className="mt-1 text-xs font-mono tracking-wider"
            >
              {row.original.code}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">Otomatis</span>
          )}
        </div>
      ),
    },
    {
      header: "Diskon",
      cell: ({ row }) => (
        <div className="font-semibold">
          {row.original.type === "PERCENTAGE" ? (
            <span className="text-emerald-600">{row.original.value}%</span>
          ) : (
            <span className="text-blue-600">
              Rp {Number(row.original.value).toLocaleString("id-ID")}
            </span>
          )}
        </div>
      ),
    },
    {
      header: "Cakupan",
      cell: ({ row }) => {
        const p = row.original;
        if (p.scope === "CATEGORY")
          return <span className="text-sm">Kat: {p.category?.name}</span>;
        if (p.scope === "MENU")
          return <span className="text-sm">Menu: {p.menu?.name}</span>;
        return (
          <span className="text-sm text-muted-foreground">Semua Menu</span>
        );
      },
    },
    {
      header: "Periode",
      cell: ({ row }) => (
        <div className="text-xs space-y-0.5">
          <div className="text-muted-foreground">
            {formatDate(row.original.startDate)}
          </div>
          <div className="text-muted-foreground">
            s/d {formatDate(row.original.endDate)}
          </div>
        </div>
      ),
    },
    {
      header: "Terpakai",
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.usageCount}
          {row.original.usageLimit ? (
            <span className="text-muted-foreground">
              {" "}
              / {row.original.usageLimit}
            </span>
          ) : (
            <span className="text-muted-foreground"> / ∞</span>
          )}
        </span>
      ),
    },
    {
      header: "Status",
      cell: ({ row }) => (
        <Badge
          variant={row.original.isActive ? "default" : "secondary"}
          className="text-xs"
        >
          {row.original.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      header: "",
      id: "actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1 justify-end">
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            onClick={() => openEdit(row.original)}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8 text-destructive hover:text-destructive"
            onClick={() => setDeleteTarget(row.original)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Manajemen Promo"
        description="Buat dan kelola promo untuk pelanggan"
        action={
          <Button onClick={openCreate} className="gap-2">
            <Plus className="size-4" /> Tambah Promo
          </Button>
        }
      />

      <div className="mt-6">
        <DataTable columns={columns} data={promos} isLoading={isLoading} />
      </div>

      {/* ── Sheet Form ─────────────────────────────────────────────────── */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-lg flex flex-col gap-0 p-0"
        >
          {/* Header */}
          <SheetHeader className="px-6 py-5 border-b bg-muted/30">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-100 p-2.5">
                <Tag className="size-5 text-amber-600" />
              </div>
              <div>
                <SheetTitle className="text-base font-bold">
                  {editing ? "Edit Promo" : "Buat Promo Baru"}
                </SheetTitle>
                <SheetDescription className="text-xs mt-0.5">
                  {editing
                    ? `Mengubah promo "${editing.name}"`
                    : "Isi detail promo untuk pelanggan"}
                </SheetDescription>
              </div>
            </div>

            {/* Live preview chip */}
            {watchedName && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-background border px-3 py-2">
                <div className="size-2 rounded-full bg-emerald-400" />
                <span className="text-xs font-medium truncate flex-1">
                  {watchedName}
                </span>
                {watchedValue > 0 && (
                  <Badge variant="secondary" className="text-xs shrink-0">
                    {type === "PERCENTAGE"
                      ? `${watchedValue}% OFF`
                      : `Rp ${Number(watchedValue).toLocaleString("id-ID")} OFF`}
                  </Badge>
                )}
                <Badge
                  variant={watchedIsActive ? "default" : "outline"}
                  className="text-xs shrink-0"
                >
                  {watchedIsActive ? "Aktif" : "Nonaktif"}
                </Badge>
              </div>
            )}
          </SheetHeader>

          {/* Scrollable body */}
          <form
            id="promo-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
          >
            {/* ── 1. Info Dasar ── */}
            <FormSection icon={Tag} title="Info Promo" color="amber">
              <Field
                label="Nama Promo"
                required
                error={form.formState.errors.name?.message}
              >
                <Input
                  {...form.register("name")}
                  placeholder="Contoh: Promo Agustus, Diskon Akhir Pekan"
                  className="h-9"
                />
              </Field>

              <Field label="Deskripsi" hint="Tampil di halaman promo pelanggan">
                <Textarea
                  {...form.register("description")}
                  placeholder="Jelaskan syarat & ketentuan promo secara singkat..."
                  rows={2}
                  className="resize-none text-sm"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Kode Promo"
                  hint="Kosongkan = otomatis diterapkan"
                >
                  <Input
                    {...form.register("code")}
                    placeholder="AGUSTUS10"
                    className="h-9 font-mono uppercase tracking-widest text-sm"
                  />
                </Field>

                <Field label="Status">
                  <div className="h-9 flex items-center gap-2.5 rounded-md border bg-background px-3">
                    <Controller
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          id="isActive"
                        />
                      )}
                    />
                    <label
                      htmlFor="isActive"
                      className="text-sm cursor-pointer select-none"
                    >
                      {watchedIsActive ? "Aktif" : "Nonaktif"}
                    </label>
                  </div>
                </Field>
              </div>
            </FormSection>

            <Separator />

            {/* ── 2. Besaran Diskon ── */}
            <FormSection
              icon={BadgeDollarSign}
              title="Besaran Diskon"
              description="Tentukan jenis dan nilai potongan harga"
              color="blue"
            >
              {/* Discount type toggle */}
              <Field label="Tipe Diskon" required>
                <Controller
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          {
                            value: "PERCENTAGE",
                            label: "Persentase",
                            icon: Percent,
                            desc: "Contoh: 10%",
                          },
                          {
                            value: "FIXED_AMOUNT",
                            label: "Nominal",
                            icon: BadgeDollarSign,
                            desc: "Contoh: Rp 10.000",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => field.onChange(opt.value)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all",
                            field.value === opt.value
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border bg-background hover:bg-muted/50",
                          )}
                        >
                          <div
                            className={cn(
                              "rounded-md p-1.5 shrink-0",
                              field.value === opt.value
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            <opt.icon className="size-3.5" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold leading-none">
                              {opt.label}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {opt.desc}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label={
                    type === "PERCENTAGE"
                      ? "Besar Diskon (%)"
                      : "Besar Diskon (Rp)"
                  }
                  required
                  error={form.formState.errors.value?.message}
                >
                  <div className="relative">
                    <Input
                      type="number"
                      {...form.register("value", { valueAsNumber: true })}
                      placeholder={type === "PERCENTAGE" ? "10" : "10000"}
                      className="h-9 pr-10"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium">
                      {type === "PERCENTAGE" ? "%" : "Rp"}
                    </span>
                  </div>
                </Field>

                <Field label="Min. Order (Rp)" hint="Opsional">
                  <Input
                    type="number"
                    {...form.register("minOrder", { valueAsNumber: true })}
                    placeholder="50000"
                    className="h-9"
                  />
                </Field>

                {type === "PERCENTAGE" && (
                  <Field
                    label="Maks. Diskon (Rp)"
                    hint="Batas maksimum potongan"
                  >
                    <Input
                      type="number"
                      {...form.register("maxDiscount", { valueAsNumber: true })}
                      placeholder="50000"
                      className="h-9"
                    />
                  </Field>
                )}
              </div>
            </FormSection>

            <Separator />

            {/* ── 3. Berlaku Untuk ── */}
            <FormSection
              icon={LayoutGrid}
              title="Berlaku Untuk"
              description="Pilih menu mana yang mendapat diskon"
              color="violet"
            >
              <Controller
                control={form.control}
                name="scope"
                render={({ field }) => (
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          value: "ALL",
                          label: "Semua Menu",
                          icon: UtensilsCrossed,
                          desc: "Berlaku untuk semua item",
                        },
                        {
                          value: "CATEGORY",
                          label: "Per Kategori",
                          icon: LayoutGrid,
                          desc: "Pilih 1 kategori",
                        },
                        {
                          value: "MENU",
                          label: "Per Menu",
                          icon: Bookmark,
                          desc: "Pilih 1 menu tertentu",
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => field.onChange(opt.value)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-center transition-all",
                          field.value === opt.value
                            ? "border-violet-400 bg-violet-50 ring-1 ring-violet-400"
                            : "border-border bg-background hover:bg-muted/50",
                        )}
                      >
                        <div
                          className={cn(
                            "rounded-lg p-1.5",
                            field.value === opt.value
                              ? "bg-violet-100 text-violet-600"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          <opt.icon className="size-4" />
                        </div>
                        <p
                          className={cn(
                            "text-[11px] font-semibold leading-tight",
                            field.value === opt.value && "text-violet-700",
                          )}
                        >
                          {opt.label}
                        </p>
                        <p className="text-[10px] text-muted-foreground leading-tight">
                          {opt.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              />

              {scope === "CATEGORY" && (
                <Field label="Pilih Kategori" required>
                  <Controller
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                      <Select
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Pilih kategori..." />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
              )}

              {scope === "MENU" && (
                <Field label="Pilih Menu" required>
                  <Controller
                    control={form.control}
                    name="menuId"
                    render={({ field }) => (
                      <Select
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Pilih menu..." />
                        </SelectTrigger>
                        <SelectContent>
                          {menus.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
              )}
            </FormSection>

            <Separator />

            {/* ── 4. Kondisi Khusus ── */}
            <FormSection
              icon={Users}
              title="Kondisi Khusus"
              description="Opsional — kosongkan jika tidak ada syarat tambahan"
              color="emerald"
            >
              <Field
                label="Nama Pelanggan Berawalan"
                hint="Pisahkan dengan koma, contoh: A,B,C"
              >
                <Input
                  {...form.register("nameStartsWith")}
                  placeholder="Contoh: A,B"
                  className="h-9 uppercase"
                />
              </Field>

              <Field
                label="Hari Berlaku"
                hint="Kosongkan = berlaku setiap hari"
              >
                <div className="grid grid-cols-7 gap-1.5 mt-0.5">
                  {DAYS.map((day, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleDay(i)}
                      title={DAYS_FULL[i]}
                      className={cn(
                        "rounded-md py-1.5 text-[11px] font-medium transition-all border",
                        selectedDays.includes(i)
                          ? "bg-emerald-500 text-white border-emerald-500 shadow-sm"
                          : "bg-background border-border text-muted-foreground hover:border-emerald-400 hover:text-emerald-600",
                      )}
                    >
                      {day}
                    </button>
                  ))}
                </div>
                {selectedDays.length > 0 && (
                  <p className="text-xs text-emerald-600 font-medium mt-1">
                    {selectedDays
                      .sort()
                      .map((d) => DAYS_FULL[d])
                      .join(", ")}
                  </p>
                )}
              </Field>

              <Field
                label="Jam Berlaku"
                hint="Kosongkan = berlaku sepanjang hari"
              >
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    {...form.register("timeStart")}
                    className="h-9 flex-1"
                  />
                  <span className="text-xs text-muted-foreground shrink-0">
                    sampai
                  </span>
                  <Input
                    type="time"
                    {...form.register("timeEnd")}
                    className="h-9 flex-1"
                  />
                </div>
              </Field>
            </FormSection>

            <Separator />

            {/* ── 5. Periode & Kuota ── */}
            <FormSection
              icon={Calendar}
              title="Periode & Kuota"
              description="Tentukan kapan promo berlaku dan batas penggunaannya"
              color="default"
            >
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Tanggal Mulai"
                  required
                  error={form.formState.errors.startDate?.message}
                >
                  <Input
                    type="datetime-local"
                    {...form.register("startDate")}
                    className="h-9 text-sm"
                  />
                </Field>

                <Field
                  label="Tanggal Berakhir"
                  required
                  error={form.formState.errors.endDate?.message}
                >
                  <Input
                    type="datetime-local"
                    {...form.register("endDate")}
                    className="h-9 text-sm"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Total Kuota" hint="Kosongkan = tidak terbatas">
                  <div className="relative">
                    <Input
                      type="number"
                      {...form.register("usageLimit", { valueAsNumber: true })}
                      placeholder="100"
                      className="h-9 pr-8"
                    />
                    <InfinityIcon className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground/50" />
                  </div>
                </Field>

                <Field label="Per Pelanggan" hint="Kosongkan = tidak terbatas">
                  <div className="relative">
                    <Input
                      type="number"
                      {...form.register("perCustomerLimit", {
                        valueAsNumber: true,
                      })}
                      placeholder="1"
                      className="h-9 pr-8"
                    />
                    <InfinityIcon className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground/50" />
                  </div>
                </Field>
              </div>
            </FormSection>
          </form>

          {/* Footer */}
          <SheetFooter className="border-t px-6 py-4 bg-muted/20">
            <div className="flex gap-2 w-full">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setSheetOpen(false)}
                disabled={isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                form="promo-form"
                className="flex-1"
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin mr-2" />
                    Menyimpan...
                  </>
                ) : editing ? (
                  "Simpan Perubahan"
                ) : (
                  "Buat Promo"
                )}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Promo"
        description={`Yakin ingin menghapus promo "${deleteTarget?.name}"? Data penggunaan promo ini juga akan ikut terhapus.`}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deletePromo.mutateAsync(deleteTarget.id);
          toast.success("Promo berhasil dihapus");
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
        isLoading={deletePromo.isPending}
      />
    </>
  );
}
