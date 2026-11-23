import { MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function WhatsAppLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 text-base font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#1ebe5b] hover:shadow-md active:translate-y-0',
        className
      )}
    >
      <MessageCircle className="h-5 w-5" />
      {children}
    </a>
  );
}
