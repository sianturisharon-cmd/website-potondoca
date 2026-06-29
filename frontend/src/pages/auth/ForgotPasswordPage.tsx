import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForgotPassword, useResetPassword } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

type Step = 'username' | 'otp' | 'success';

const STEPS: { key: Step; label: string }[] = [
  { key: 'username', label: 'Username' },
  { key: 'otp', label: 'Reset' },
];

// ─── Step 1: Username ──────────────────────────────────────────────────────────
const usernameSchema = z.object({
  username: z.string().min(1, 'Username wajib diisi'),
});
type UsernameForm = z.infer<typeof usernameSchema>;

// ─── Step 2: OTP + New Password ───────────────────────────────────────────────
const resetSchema = z.object({
  otp: z.string().length(6, 'OTP harus 6 digit'),
  newPassword: z.string().min(6, 'Password minimal 6 karakter'),
  confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Password tidak cocok',
  path: ['confirmPassword'],
});
type ResetForm = z.infer<typeof resetSchema>;

export const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('username');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const forgotPassword = useForgotPassword();
  const resetPassword = useResetPassword();

  const usernameForm = useForm<UsernameForm>({ resolver: zodResolver(usernameSchema) });
  const resetForm = useForm<ResetForm>({ resolver: zodResolver(resetSchema) });

  const onSubmitUsername = (d: UsernameForm) => {
    forgotPassword.mutate(
      { username: d.username },
      { onSuccess: () => { setUsername(d.username); setStep('otp'); } }
    );
  };

  const onSubmitReset = (d: ResetForm) => {
    resetPassword.mutate(
      { username, otp: d.otp, newPassword: d.newPassword },
      { onSuccess: () => setStep('success') }
    );
  };

  return (
    <AuthLayout
      title="Lupa Password"
      subtitle={
        step === 'username'
          ? 'Masukkan username untuk mendapatkan kode OTP'
          : step === 'otp'
          ? `OTP dikirim ke WhatsApp akun "${username}"`
          : undefined
      }
    >
      {/* Step indicator */}
      {step !== 'success' && (
        <div className="flex items-center gap-2">
          {STEPS.map((s, i) => {
            const currentIdx = STEPS.findIndex((x) => x.key === step);
            const done = i < currentIdx;
            const active = i === currentIdx;
            return (
              <div key={s.key} className="flex items-center gap-2 flex-1">
                <div className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold border transition-colors',
                  active ? 'bg-primary text-primary-foreground border-primary' :
                  done ? 'bg-primary/20 text-primary border-primary/30' :
                  'bg-muted text-muted-foreground border-border'
                )}>
                  {i + 1}
                </div>
                <span className={cn(
                  'text-xs font-medium',
                  active ? 'text-foreground' : 'text-muted-foreground'
                )}>
                  {s.label}
                </span>
                {i < STEPS.length - 1 && (
                  <div className={cn(
                    'flex-1 h-px',
                    done ? 'bg-primary/30' : 'bg-border'
                  )} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Step 1 — Username */}
      {step === 'username' && (
        <form onSubmit={usernameForm.handleSubmit(onSubmitUsername)} className="space-y-5">
          <Field label="Username" error={usernameForm.formState.errors.username?.message}>
            <Input
              id="username"
              className="h-11"
              placeholder="Masukkan username akun kamu"
              autoComplete="username"
              {...usernameForm.register('username')}
            />
          </Field>

          <Button type="submit" className="w-full h-12 text-base" disabled={forgotPassword.isPending}>
            {forgotPassword.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Kirim Kode OTP
          </Button>

          <Link
            to="/login"
            className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
          >
            <ArrowLeft className="size-4" />
            Kembali ke login
          </Link>
        </form>
      )}

      {/* Step 2 — OTP + New Password */}
      {step === 'otp' && (
        <form onSubmit={resetForm.handleSubmit(onSubmitReset)} className="space-y-5">
          <Field label="Kode OTP" error={resetForm.formState.errors.otp?.message}>
            <Input
              id="otp"
              className="h-14 text-center tracking-[0.5em] text-xl font-bold"
              placeholder="• • • • • •"
              maxLength={6}
              inputMode="numeric"
              {...resetForm.register('otp')}
            />
            <p className="text-xs text-muted-foreground">Cek pesan WhatsApp kamu</p>
          </Field>

          <Field label="Password Baru" error={resetForm.formState.errors.newPassword?.message}>
            <div className="relative">
              <Input
                id="newPassword"
                type={showPassword ? 'text' : 'password'}
                className="h-11 pr-11"
                placeholder="Minimal 6 karakter"
                {...resetForm.register('newPassword')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>

          <Field label="Konfirmasi Password" error={resetForm.formState.errors.confirmPassword?.message}>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                className="h-11 pr-11"
                placeholder="Ulangi password baru"
                {...resetForm.register('confirmPassword')}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>

          <Button type="submit" className="w-full h-12 text-base" disabled={resetPassword.isPending}>
            {resetPassword.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Reset Password
          </Button>

          <button
            type="button"
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1 flex items-center justify-center gap-1.5"
            onClick={() => setStep('username')}
          >
            <ArrowLeft className="size-4" />
            Kembali
          </button>
        </form>
      )}

      {/* Step 3 — Success */}
      {step === 'success' && (
        <div className="text-center space-y-5 py-4">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-green-50 border border-green-200">
            <CheckCircle2 className="size-10 text-green-500" />
          </div>
          <div>
            <p className="font-bold text-lg">Password Berhasil Direset!</p>
            <p className="text-muted-foreground text-sm mt-1.5 leading-relaxed">
              Gunakan password baru kamu untuk masuk ke akun.
            </p>
          </div>
          <Button className="w-full h-12 text-base" onClick={() => navigate({ to: '/login' })}>
            Kembali ke Login
          </Button>
        </div>
      )}
    </AuthLayout>
  );
};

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
