import Link from 'next/link';
import { Mail } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { WhatsAppLink } from '@/components/site/whatsapp-link';
import { PLATFORM_PHONE_DISPLAY, PLATFORM_WHATSAPP_URL } from '@/lib/platform';

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="container-shoghla flex flex-1 items-center py-16 sm:py-24">
        <div className="mx-auto w-full max-w-2xl rounded-3xl border border-border/70 bg-white p-8 text-center shadow-xl shadow-primary-dark/5 sm:p-12">
          <h1 className="text-3xl font-bold text-foreground">تواصل مع منصة شغلة</h1>
          <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted-foreground">
            لأي استفسار عن المنصة أو مشكلة في حسابك أو طلبك، راسلنا عبر واتساب وسنرد عليك في أقرب وقت.
          </p>

          <div className="mt-8 flex flex-col items-center gap-4">
            <WhatsAppLink href={PLATFORM_WHATSAPP_URL} className="w-full sm:w-auto">
              تواصل عبر واتساب
            </WhatsAppLink>
            <p dir="ltr" className="text-sm font-semibold text-primary-dark">
              {PLATFORM_PHONE_DISPLAY}
            </p>
          </div>

          <div className="mt-10 flex items-center justify-center gap-2 border-t border-border/60 pt-6 text-sm text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span>للاستفسارات الأخرى يمكنك استخدام واتساب أعلاه.</span>
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            <Link href="/how-it-works" className="font-semibold text-primary hover:underline">
              اعرف كيف تعمل المنصة
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
