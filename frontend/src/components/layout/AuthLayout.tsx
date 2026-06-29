import type { ReactNode } from 'react';
import { Store } from 'lucide-react';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export const AuthLayout = ({ children, title, subtitle }: AuthLayoutProps) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-lg mb-5">
            <Store className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Potondoca Elite</h1>
          <p className="text-muted-foreground text-sm mt-1.5">Sistem Manajemen Kafe</p>
        </div>

        {/* Card */}
        <div className="bg-background rounded-2xl border shadow-md px-8 py-8 space-y-6">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            {subtitle && (
              <p className="text-muted-foreground text-sm mt-1.5 leading-relaxed">{subtitle}</p>
            )}
          </div>
          {children}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          &copy; {new Date().getFullYear()} Potondoca Elite. All rights reserved.
        </p>
      </div>
    </div>
  );
};
