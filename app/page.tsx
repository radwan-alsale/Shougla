import {
  Wrench,
  Zap,
  PaintRoller,
  Hammer,
  Wind,
  Sparkles,
  Search,
  FileText,
  Handshake,
  Star,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Users,
  TrendingUp,
  HelpCircle,
  ChevronLeft,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { HeroSearch, HeroActions } from '@/components/site/hero-search';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CATEGORIES_DATA, FAQS, HERO_TILES, CTA_IMAGE } from '@/lib/constants';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Wrench,
  Zap,
  PaintRoller,
  Hammer,
  Wind,
  Sparkles,
  Building2,
};

const steps = [
  {
    icon: FileText,
    title: 'صِف شغلتك',
    desc: 'اختر القسم والموقع، واكتب تفاصيل شغلتك وأضف صور. يستغرق الأمر دقائق.',
  },
  {
    icon: Handshake,
    title: 'استقبل العروض',
    desc: 'يصلك عروض من معلمين مهرة. قارن الأسعار، مدة الإنجاز، والتقييمات.',
  },
  {
    icon: CheckCircle2,
    title: 'اختر المعلم',
    desc: 'اقبل العرض المناسب، تواصل مع المعلم عبر واتساب أو اتصال مباشر.',
  },
  {
    icon: Star,
    title: 'قيّم الشغلة',
    desc: 'بعد إتمام العمل، قيّم المعلم وساعد غيرك يختار المعلم المناسب.',
  },
];

const advantages = [
  {
    icon: ShieldCheck,
    title: 'معلمون موثوقون',
    desc: 'ملفات مهنية مفصّلة مع تقييمات صادقة من زبائن فعليين.',
  },
  {
    icon: TrendingUp,
    title: 'أسعار تنافسية',
    desc: 'احصل على عروض متعددة واختر الأنسب لميزانيتك.',
  },
  {
    icon: Clock,
    title: 'وفّر وقتك',
    desc: 'بدل ما تدور على معلم، شغلات تجيب المعلمين إلك.',
  },
  {
    icon: Users,
    title: 'مجتمع محلي',
    desc: 'معلمون من منطقتك يعرفون احتياجاتك وبيئتها.',
  },
];

const trustImages = [
  {
    url: '/images/craft-carpentry-damascus.jpg',
    label: 'نجارة يدوية',
  },
  {
    url: '/images/cat-construction-latakia.jpg',
    label: 'عمار وبناء',
  },
  {
    url: '/images/craft-welding-idlib.jpg',
    label: 'حدادة',
  },
  {
    url: '/images/craft-handicraft-damascus.jpg',
    label: 'حرف يدوية',
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden bg-hero-pattern text-white">
        <div className="absolute inset-0" aria-hidden>
          <div className="grid h-full w-full grid-cols-2 grid-rows-4 gap-1 sm:grid-cols-4 sm:grid-rows-2">
            {HERO_TILES.map((tile) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={tile.src}
                src={tile.src}
                alt=""
                className="h-full w-full object-cover"
              />
            ))}
          </div>
          <div className="absolute inset-0 bg-primary-dark/25" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary-dark)_/_0.75)_0%,hsl(var(--primary-dark)_/_0.3)_45%,transparent_75%)]" />
        </div>
        <div className="container-shoghla relative flex flex-col items-center py-16 text-center sm:py-20 lg:py-28">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-white/90 backdrop-blur">
            <Sparkles className="h-4 w-4" />
            منصة الخدمات المنزلية في سوريا
          </span>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
            كل شغلة إلها معلم!
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
            لاقِ المعلم المناسب لشغلتك، قارن الأسعار وشوف التقييمات، وخلي
            شغلتك علينا.
          </p>

          <div className="mt-8 w-full max-w-3xl">
            <HeroSearch />
          </div>

          <HeroActions />
        </div>

        {/* wave divider */}
        <svg
          className="absolute bottom-0 left-0 w-full text-white"
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path
            fill="currentColor"
            d="M0,40 C240,70 480,0 720,20 C960,40 1200,70 1440,30 L1440,60 L0,60 Z"
          />
        </svg>
      </section>

      {/* Popular services with photos */}
      <section className="container-shoghla py-16 sm:py-20">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold text-foreground">الأقسام الشائعة</h2>
          <p className="mt-2 text-muted-foreground">
            اختر القسم المناسب لشغلتك
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES_DATA.map((cat) => {
            const Icon = iconMap[cat.icon] ?? Wrench;
            return (
              <Link
                key={cat.slug}
                href={`/professionals?category=${cat.slug}`}
                className="group"
              >
                <Card className="h-full overflow-hidden border-border/60 transition-all hover:border-primary/40 hover:shadow-lg">
                  <div className="relative h-32 overflow-hidden sm:h-40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={cat.name_ar}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/70 to-transparent" />
                    <div className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg bg-white/90 text-primary shadow-sm">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <CardContent className="p-3 text-center sm:p-4">
                    <span className="text-sm font-semibold text-foreground sm:text-base">
                      {cat.name_ar}
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link href="/categories">
            <Button variant="outline" className="font-medium">
              عرض كل الأقسام
              <ChevronLeft className="ml-1 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-accent/40 py-16 sm:py-20" id="how-it-works">
        <div className="container-shoghla">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold text-foreground">
              كيف تعمل شغلات
            </h2>
            <p className="mt-2 text-muted-foreground">
              من طلب الخدمة حتى إنجازها في 4 خطوات
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <div key={step.title} className="relative">
                <Card className="h-full border-border/60 bg-white">
                  <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <step.icon className="h-7 w-7" />
                    </div>
                    <span className="absolute -top-3 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-primary-dark text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <h3 className="text-lg font-bold text-foreground">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step.desc}
                    </p>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust / gallery strip */}
      <section className="container-shoghla py-16 sm:py-20">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold text-foreground">
            معلمية على قد الشغلة
          </h2>
          <p className="mt-2 text-muted-foreground">
            مهنيون مهرة في كل المجالات، جاهزون لخدمتك
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {trustImages.map((img) => (
            <div
              key={img.label}
              className="group relative overflow-hidden rounded-2xl"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={`معلم ${img.label}`}
                className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:h-56"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/80 via-transparent to-transparent" />
              <span className="absolute bottom-3 right-3 rounded-lg bg-white/90 px-3 py-1 text-sm font-semibold text-primary-dark shadow-sm">
                {img.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Why choose */}
      <section className="bg-accent/40 py-16 sm:py-20">
        <div className="container-shoghla">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold text-foreground">
              لماذا شغلات
            </h2>
            <p className="mt-2 text-muted-foreground">
              كل ما تحتاجه لإنجاز شغلتك في مكان واحد
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {advantages.map((adv) => (
              <Card
                key={adv.title}
                className="border-border/60 bg-white transition-all hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
                    <adv.icon className="h-6 w-6" />
                  </div>
                  <h3 className="mb-2 text-lg font-bold text-foreground">
                    {adv.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {adv.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner with image */}
      <section className="container-shoghla py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={CTA_IMAGE}
            alt="شارع في دمشق القديمة"
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-primary-dark/90 via-primary/85 to-primary-dark/80" />
          <div className="relative px-6 py-12 text-center text-white sm:px-12 sm:py-16">
            <h2 className="text-2xl font-bold sm:text-3xl">
              بدك معلم؟ شغلتك علينا!
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-white/85">
              انشر طلبك الآن وابدأ باستقبال عروض من معلمين موثوقين في منطقتك.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register?role=customer">
                <Button
                  size="lg"
                  className="w-full bg-white text-primary-dark hover:bg-accent sm:w-auto"
                >
                  أنشئ طلبك الآن
                </Button>
              </Link>
              <Link href="/how-it-works">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white sm:w-auto"
                >
                  تعرّف أكثر
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-shoghla pb-20">
        <div className="mx-auto max-w-3xl">
          <div className="mb-10 text-center">
            <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
              <HelpCircle className="h-6 w-6" />
            </div>
            <h2 className="text-3xl font-bold text-foreground">
              الأسئلة الشائعة
            </h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`item-${i}`}
                className="rounded-xl border border-border/60 bg-white px-4 data-[state=open]:shadow-sm mb-3"
              >
                <AccordionTrigger className="text-right text-base font-semibold hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
