import { ReactNode, useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAdminLogin, useAdminSession } from '@/lib/admin-api';

/**
 * Wraps the admin CRM. Shows a password login screen until the shared
 * admin session cookie is present.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const { data: session, isLoading } = useAdminSession();
  const login = useAdminLogin();
  const [password, setPassword] = useState('');

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] dark bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (session?.isAdmin) return <>{children}</>;

  return (
    <div className="min-h-[100dvh] dark bg-background text-foreground flex items-center justify-center p-6">
      <form
        className="w-full max-w-sm border border-border bg-card p-8 space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (password) login.mutate(password);
        }}
        data-testid="admin-login-form"
      >
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-primary" />
          <h1 className="font-mono font-bold uppercase tracking-wider text-sm">Spartan Capital Admin Login</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Manage Spartan Capital, VTNAM Sports and Ethereal.AI from one secure portal.
        </p>
        <Input
          type="password"
          placeholder="Admin password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          data-testid="input-admin-password"
        />
        {login.isError && (
          <p className="text-sm text-destructive" data-testid="text-login-error">
            {(login.error as Error)?.message === 'Invalid password'
              ? 'Incorrect shared admin password. Use the current ADMIN_PASSWORD configured for this app.'
              : (login.error as Error)?.message || 'Login failed'}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={login.isPending || !password} data-testid="button-admin-login">
          {login.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign in'}
        </Button>
      </form>
    </div>
  );
}
