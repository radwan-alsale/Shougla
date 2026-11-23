'use client';

import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { AuthGuard } from '@/components/site/auth-guard';
import { DetailsForm } from '@/components/profile/details-form';
import { PortfolioEditor } from '@/components/profile/portfolio-editor';
import { ServiceAreasEditor } from '@/components/profile/service-areas-editor';
import { ServicesEditor } from '@/components/profile/services-editor';
import { useAuth } from '@/lib/auth-context';

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      <p className="mb-6 mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      {children}
    </section>
  );
}

function ProfileContent() {
  const { user, profile } = useAuth();
  if (!user || !profile) return null;
  const isProfessional = profile.role === 'professional';

  return (
    <div className="space-y-8">
      <Section title="بياناتي" description="اسمك ورقم هاتفك. لا يظهر رقمك لأي شخص قبل قبول عرض أو تقديم عرض.">
        <DetailsForm />
      </Section>

      {isProfessional && (
        <>
          <Section title="تخصصاتي" description="الشغلات المفتوحة في تخصصاتك تظهر لك، وتظهر هذه التخصصات للزبائن في ملفك.">
            <ServicesEditor professionalId={user.id} />
          </Section>
          <Section title="مناطق عملي" description="حدد المحافظات والمدن والأحياء التي تعمل فيها.">
            <ServiceAreasEditor professionalId={user.id} />
          </Section>
          <Section title="أعمالي السابقة" description="صور توضح جودة عملك. تظهر في ملفك العام للزبائن.">
            <PortfolioEditor professionalId={user.id} />
          </Section>
        </>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AuthGuard>
        <main className="container-shoghla flex-1 py-12 sm:py-16">
          <div className="mx-auto max-w-3xl">
            <p className="text-sm font-semibold text-primary">حسابي</p>
            <h1 className="mt-2 text-3xl font-bold text-foreground">الملف الشخصي</h1>
            <p className="mb-10 mt-2 text-muted-foreground">حدّث بياناتك وخدماتك لتصلك الطلبات والعروض الأنسب.</p>
            <ProfileContent />
          </div>
        </main>
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}
