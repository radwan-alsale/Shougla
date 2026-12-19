'use client';

import { useEffect, useState } from 'react';
import { Loader2, Mail, Phone, UserRound } from 'lucide-react';
import { WhatsAppLink } from '@/components/site/whatsapp-link';
import { ErrorNotice } from '@/components/site/form-kit';
import { buildWhatsAppUrl } from '@/lib/platform';
import { getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';
import type { ContactDetails } from '@/lib/types';

export function ContactCard({ requestId, requestTitle }: { requestId: string; requestTitle: string }) {
  const [contact, setContact] = useState<ContactDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error: rpcError } = await supabase.rpc('get_request_contact', { p_request_id: requestId });
      if (!active) return;
      if (rpcError) {
        setError(getErrorMessage(rpcError, 'تعذّر تحميل بيانات التواصل'));
        return;
      }
      setContact(((data ?? []) as ContactDetails[])[0] ?? null);
    })();
    return () => {
      active = false;
    };
  }, [requestId]);

  if (error) return <ErrorNotice message={error} />;

  if (!contact) {
    return (
      <div className="flex justify-center py-10 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const whatsappUrl = contact.contact_phone
    ? buildWhatsAppUrl(
        contact.contact_phone,
        `مرحباً ${contact.contact_name ?? ''}، أتواصل معك بخصوص الشغلة: ${requestTitle} عبر منصة شغلات.`
      )
    : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <UserRound className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">الشخص الذي ستتواصل معه</p>
          <p className="font-bold text-foreground">{contact.contact_name?.trim() || 'بدون اسم'}</p>
        </div>
      </div>

      <ul className="space-y-3 text-sm">
        <li className="flex items-center gap-2 text-foreground">
          <Phone className="h-4 w-4 text-primary" />
          <span dir="ltr">{contact.contact_phone || 'لم يُضف رقم هاتف'}</span>
        </li>
        <li className="flex items-center gap-2 text-foreground">
          <Mail className="h-4 w-4 text-primary" />
          {contact.contact_email ? (
            <a href={`mailto:${contact.contact_email}`} className="break-all underline-offset-4 hover:underline" dir="ltr">
              {contact.contact_email}
            </a>
          ) : (
            <span>لا يوجد بريد إلكتروني</span>
          )}
        </li>
      </ul>

      <div className="flex flex-col gap-3 sm:flex-row">
        {whatsappUrl && (
          <WhatsAppLink href={whatsappUrl} className="w-full sm:w-auto">
            تواصل عبر واتساب
          </WhatsAppLink>
        )}
        {contact.contact_email && (
          <a
            href={`mailto:${contact.contact_email}?subject=${encodeURIComponent(`بخصوص شغلة: ${requestTitle}`)}`}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-6 font-semibold text-foreground transition hover:border-primary hover:text-primary"
          >
            <Mail className="h-4 w-4" />
            أرسل بريداً
          </a>
        )}
      </div>
    </div>
  );
}
