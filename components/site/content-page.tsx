import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';

export interface ContentSection {
  heading: string;
  paragraphs: string[];
}

export function ContentPage({
  eyebrow,
  title,
  intro,
  sections,
  footnote,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: ContentSection[];
  footnote?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border/60 bg-gradient-to-b from-accent/70 to-white py-14 sm:py-20">
          <div className="container-shoghla max-w-3xl">
            <p className="text-sm font-semibold text-primary">{eyebrow}</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight text-foreground sm:text-4xl">{title}</h1>
            <p className="mt-5 text-lg leading-loose text-muted-foreground">{intro}</p>
          </div>
        </section>
        <div className="container-shoghla max-w-3xl space-y-12 py-14 sm:py-16">
          {sections.map((section, index) => (
            <section key={section.heading} className="space-y-4">
              <h2 className="flex items-center gap-3 text-xl font-bold text-foreground">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-sm text-primary-dark">
                  {index + 1}
                </span>
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="leading-loose text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          {footnote && (
            <div className="rounded-2xl border border-border/70 bg-accent/40 p-6 text-sm leading-loose text-foreground">
              {footnote}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
