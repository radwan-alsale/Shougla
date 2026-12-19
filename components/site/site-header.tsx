'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogOut, Menu, Wrench, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

interface NavLink {
  href: string;
  label: string;
}

const PUBLIC_LINKS: NavLink[] = [
  { href: '/', label: 'الرئيسية' },
  { href: '/categories', label: 'الأقسام' },
  { href: '/professionals', label: 'تصفّح المعلمين' },
  { href: '/how-it-works', label: 'كيف تعمل المنصة' },
];

const CUSTOMER_LINKS: NavLink[] = [
  { href: '/categories', label: 'الأقسام' },
  { href: '/professionals', label: 'تصفّح المعلمين' },
  { href: '/my-requests', label: 'طلباتي' },
  { href: '/requests/new', label: 'طلب خدمة جديد' },
];

const PROFESSIONAL_LINKS: NavLink[] = [
  { href: '/available-requests', label: 'الطلبات المتاحة' },
  { href: '/my-offers', label: 'عروضي' },
  { href: '/profile', label: 'ملفي المهني' },
];
const ADMIN_LINKS: NavLink[] = [
  { href: '/admin', label: 'لوحة التحكم' },
  { href: '/admin/users', label: 'إدارة المستخدمين' },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, signOut } = useAuth();

  const links =
  user?.app_metadata?.role === 'admin'
    ? ADMIN_LINKS
    : profile?.role === 'customer'
      ? CUSTOMER_LINKS
      : profile?.role === 'professional'
        ? PROFESSIONAL_LINKS
        : PUBLIC_LINKS;
  const signedIn = Boolean(user);

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    router.push('/');
  };

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-white/95 backdrop-blur-md">
      <div className="container-shoghla flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Wrench className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-xl font-bold text-primary-dark">شغلات</span>
            <span className="text-[10px] font-medium text-muted-foreground">كل شغلة إلها معلم</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                isActive(link.href) ? 'bg-accent text-primary-dark' : 'text-muted-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {signedIn ? (
            <Button variant="ghost" className="font-medium" onClick={handleSignOut}>
              <LogOut className="ml-2 h-4 w-4" />
              تسجيل الخروج
            </Button>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" className="font-medium">
                  تسجيل الدخول
                </Button>
              </Link>
              <Link href="/register">
                <Button className="font-medium shadow-sm">إنشاء حساب</Button>
              </Link>
            </>
          )}
        </div>

        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="القائمة"
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <div
        className={cn(
          'overflow-hidden border-t border-border/60 bg-white transition-all duration-300 lg:hidden',
          open ? 'max-h-[600px]' : 'max-h-0 border-t-0'
        )}
      >
        <div className="container-shoghla flex flex-col gap-1 py-4">
          {[{ href: '/', label: 'الرئيسية' }, ...links.filter((l) => l.href !== '/')].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={cn(
                'rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent',
                isActive(link.href) ? 'bg-accent text-primary-dark' : 'text-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-2 flex flex-col gap-2">
            {signedIn ? (
              <Button variant="outline" className="w-full font-medium" onClick={handleSignOut}>
                تسجيل الخروج
              </Button>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full font-medium">
                    تسجيل الدخول
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setOpen(false)}>
                  <Button className="w-full font-medium">إنشاء حساب</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
