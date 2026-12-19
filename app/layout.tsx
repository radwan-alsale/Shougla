import './globals.css';
import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import { AuthProvider } from '@/lib/auth-context';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cairo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'شغلات | كل شغلة إلها معلم!',
  description:
    'منصة شغلات تربط بين الزبائن والمعلمين في سوريا. ابحث عن معلم موثوق، قارن الأسعار والتقييمات، وخلي شغلتك علينا.',
  keywords: ['شغلات', 'معلم', 'سوريا', 'خدمات منزلية', 'دمشق', 'سباكة', 'كهرباء'],
  openGraph: {
    title: 'شغلات | كل شغلة إلها معلم!',
    description: 'لاقِ المعلم المناسب لشغلتك، قارن الأسعار وشوف التقييمات.',
    locale: 'ar_SY',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.variable} font-sans antialiased`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
