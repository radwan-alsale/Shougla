import Link from 'next/link';
import { Wrench, MessageCircle, MapPin } from 'lucide-react';
import { PLATFORM_PHONE_DISPLAY, PLATFORM_WHATSAPP_URL } from '@/lib/platform';

const footerLinks = {
  platform: {
    title: 'المنصة',
    links: [
      { href: '/categories', label: 'الأقسام' },
      { href: '/professionals', label: 'تصفّح المعلمين' },
      { href: '/how-it-works', label: 'كيف تعمل المنصة' },
      { href: '/register', label: 'سجّل كمعلم' },
    ],
  },
  legal: {
    title: 'قانوني',
    links: [
      { href: '/terms', label: 'الشروط والأحكام' },
      { href: '/privacy', label: 'سياسة الخصوصية' },
      { href: '/contact', label: 'تواصل معنا' },
    ],
  },
};

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-primary-dark text-white">
      <div className="container-shoghla py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <Wrench className="h-5 w-5" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-xl font-bold">شغلات</span>
                <span className="text-[11px] text-white/70">
                  كل شغلة إلها معلم
                </span>
              </div>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
              منصة سورية تربطك بالمعلمين الموثوقين. صِف شغلتك، استقبل العروض،
              قارن الأسعار والتقييمات، واختر المعلم المناسب.
            </p>
            <div className="mt-5 space-y-2 text-sm text-white/80">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-white/60" />
                <span>دمشق، سوريا</span>
              </div>
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([key, col]) => (
            <div key={key}>
              <h4 className="mb-4 text-sm font-bold text-white">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/70 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-sm text-white/60 sm:flex-row">
          <p>© {new Date().getFullYear()} شغلات. جميع الحقوق محفوظة.</p>
          <p>صُنع في سوريا</p>
        </div>
      </div>
    </footer>
  );
}
