'use client';

import { useState } from 'react';
import { Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice } from '@/components/site/form-kit';
import { getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';
import type { ServiceRequest } from '@/lib/types';

interface OwnerRequestActionsProps {
  request: Pick<ServiceRequest, 'id' | 'status'>;
  onChanged: () => void;
}

export function OwnerRequestActions({ request, onChanged }: OwnerRequestActionsProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (request.status !== 'open') return null;

  const cancel = async () => {
    setError(null);
    setBusy(true);
    const result = await supabase.from('service_requests').update({ status: 'cancelled' }).eq('id', request.id);
    setBusy(false);
    setConfirming(false);
    if (result.error) {
      setError(getErrorMessage(result.error, 'تعذّر إلغاء الطلب، حاول مرة أخرى'));
      return;
    }
    onChanged();
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-white p-5 shadow-sm">
      <ErrorNotice message={error} />
      {confirming ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-foreground">هل تريد إلغاء هذا الطلب؟ لن يستقبل المعلمون عروضاً جديدة.</p>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
              تراجع
            </Button>
            <Button variant="destructive" onClick={cancel} disabled={busy}>
              {busy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              نعم، ألغِ الطلب
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">يمكنك إلغاء الطلب إذا لم تعد بحاجة إليه.</p>
          <Button variant="outline" onClick={() => setConfirming(true)}>
            <XCircle className="ml-2 h-4 w-4" />
            إلغاء الطلب
          </Button>
        </div>
      )}
    </div>
  );
}
