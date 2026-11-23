'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import type { UserRole } from '@/lib/types';
import { Button } from '@/components/ui/button';

export function AuthGuard({
  role,
  children,
}: {
  role?: Exclude<UserRole, 'admin'>;
  children: ReactNode;
}) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, pathname, router]);

  if (loading || !user) {
    return (
      <div className="flex flex-1 items-center justify-center py-32 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-32 text-center">
        <p className="text-muted-foreground">تعذّر تحميل بيانات حسابك. حاول تحديث الصفحة.</p>
      </div>
    );
  }

  if (role && profile.role !== role) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-32 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">هذه الصفحة غير متاحة لحسابك</h1>
        <p className="max-w-md text-muted-foreground">
          {role === 'customer'
            ? 'هذه الصفحة مخصصة للزبائن.'
            : 'هذه الصفحة مخصصة للمعلمين.'}
        </p>
        <Button asChild variant="outline">
          <Link href="/">العودة للرئيسية</Link>
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
