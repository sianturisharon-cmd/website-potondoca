import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from '@tanstack/react-router';
import { Eye, EyeOff, Loader2, Phone, User } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InputGroup, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import {
  useStaffLogin,
  useCustomerRequestOtp,
  useCustomerVerifyOtp,
} from '@/hooks/useAuth';

// ─── Staff Login ───────────────────────────────────────────────────────────────
const staffSchema = z.object({
  username: z.string().min(1, 'Username wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
});
type StaffForm = z.infer<typeof staffSchema>;

const StaffLoginForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const staffLogin = useStaffLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StaffForm>({ resolver: zodResolver(staffSchema) });

  return (
    <form onSubmit={handleSubmit((d) => staffLogin.mutate(d))} className="space-y-5">
      <Field label="Username" error={errors.username?.message}>
        <InputGroup className="h-11">
          <InputGroupText className="pl-3.5"><User className="size-4" /></InputGroupText>
          <InputGroupInput
            id="username"
            placeholder="Masukkan username"
            autoComplete="username"
            {...register('username')}
          />
        </InputGroup>
      </Field>

      <Field label="Password" error={errors.password?.message}>
        <InputGroup className="h-11">
          <InputGroupInput
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Masukkan password"
            autoComplete="current-password"
            {...register('password')}
          />
          <InputGroupText
            className="cursor-pointer pr-3"
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </InputGroupText>
        </InputGroup>
      </Field>

      <div className="flex justify-end">
        <Link to="/forgot-password" className="text-sm text-primary hover:underline">
          Lupa password?
        </Link>
      </div>

      <Button type="submit" className="w-full h-12 text-base" disabled={staffLogin.isPending}>
        {staffLogin.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
        Masuk
      </Button>
    </form>
  );
};

// ─── Customer OTP Login ────────────────────────────────────────────────────────
const phoneSchema = z.object({
  phone: z
    .string()
    .min(10, 'Nomor WA tidak valid')
    .regex(/^(08|\+628|628)\d{8,11}$/, 'Format: 08xxx atau +628xxx'),
});
type PhoneForm = z.infer<typeof phoneSchema>;

const otpSchema = z.object({
  otp: z.string().length(6, 'OTP harus 6 digit'),
  name: z.string().min(1, 'Nama wajib diisi').optional(),
});
type OtpForm = z.infer<typeof otpSchema>;

const CustomerLoginForm = () => {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);

  const requestOtp = useCustomerRequestOtp();
  const verifyOtp = useCustomerVerifyOtp();

  const phoneForm = useForm<PhoneForm>({ resolver: zodResolver(phoneSchema) });
  const otpForm = useForm<OtpForm>({
    resolver: zodResolver(
      isNewUser
        ? otpSchema.extend({ name: z.string().min(1, 'Nama wajib diisi untuk pendaftaran') })
        : otpSchema
    ),
  });

  const onRequestOtp = (d: PhoneForm) => {
    requestOtp.mutate(
      { phone: d.phone },
      {
        onSuccess: (res) => {
          setPhone(d.phone);
          setIsNewUser(res.data?.isNewUser ?? false);
          setStep('otp');
        },
      }
    );
  };

  const onVerifyOtp = (d: OtpForm) => {
    verifyOtp.mutate({ phone, otp: d.otp, name: d.name });
  };

  if (step === 'otp') {
    return (
      <form onSubmit={otpForm.handleSubmit(onVerifyOtp)} className="space-y-5">
        <div className="rounded-xl bg-muted/50 border px-4 py-3 text-sm">
          <p className="text-muted-foreground text-xs mb-0.5">OTP dikirim ke</p>
          <p className="font-semibold">{phone}</p>
        </div>

        {isNewUser && (
          <Field label="Nama Lengkap" error={otpForm.formState.errors.name?.message}>
            <Input
              id="name"
              className="h-11"
              placeholder="Masukkan nama kamu"
              {...otpForm.register('name')}
            />
          </Field>
        )}

        <Field label="Kode OTP" error={otpForm.formState.errors.otp?.message}>
          <Input
            id="otp"
            className="h-14 text-center tracking-[0.5em] text-xl font-bold"
            placeholder="• • • • • •"
            maxLength={6}
            inputMode="numeric"
            {...otpForm.register('otp')}
          />
          <p className="text-xs text-muted-foreground">Cek pesan WhatsApp kamu</p>
        </Field>

        <Button type="submit" className="w-full h-12 text-base" disabled={verifyOtp.isPending}>
          {verifyOtp.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
          {isNewUser ? 'Daftar & Masuk' : 'Verifikasi OTP'}
        </Button>

        <button
          type="button"
          className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
          onClick={() => setStep('phone')}
        >
          Ganti nomor WhatsApp
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={phoneForm.handleSubmit(onRequestOtp)} className="space-y-5">
      <Field label="Nomor WhatsApp" error={phoneForm.formState.errors.phone?.message}>
        <InputGroup className="h-11">
          <InputGroupText className="pl-3.5"><Phone className="size-4" /></InputGroupText>
          <InputGroupInput
            id="phone"
            placeholder="08xxxxxxxxxx"
            inputMode="tel"
            {...phoneForm.register('phone')}
          />
        </InputGroup>
        <p className="text-xs text-muted-foreground">Format: 08xxx atau +628xxx</p>
      </Field>

      <Button type="submit" className="w-full h-12 text-base" disabled={requestOtp.isPending}>
        {requestOtp.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
        Kirim Kode OTP
      </Button>
    </form>
  );
};

// ─── Main Page ─────────────────────────────────────────────────────────────────
export const LoginPage = () => (
  <AuthLayout title="Selamat Datang" subtitle="Silakan masuk ke akun kamu">
    <Tabs defaultValue="customer">
      <TabsList className="w-full h-11 mb-6">
        <TabsTrigger value="customer" className="flex-1 h-9">Customer</TabsTrigger>
        <TabsTrigger value="staff" className="flex-1 h-9">Staff / Owner</TabsTrigger>
      </TabsList>
      <TabsContent value="customer">
        <CustomerLoginForm />
      </TabsContent>
      <TabsContent value="staff">
        <StaffLoginForm />
      </TabsContent>
    </Tabs>
  </AuthLayout>
);

// ─── Field helper ──────────────────────────────────────────────────────────────
function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
