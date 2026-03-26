'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { PotteryDesign } from '@/lib/geometry/types';
import { deserialize } from '@/lib/utils/design-serializer';
import { DesignWorkspace } from '@/components/design/design-workspace';

const SESSION_KEY = 'formbook-design-state';

function DesignContent() {
  const searchParams = useSearchParams();
  const templateId = searchParams.get('template');
  const entryId = searchParams.get('id');

  const [initialDesign, setInitialDesign] = useState<PotteryDesign | undefined>(undefined);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      // Check for sessionStorage restore (returning from auth redirect)
      const sessionState = sessionStorage.getItem(SESSION_KEY);
      if (sessionState && !entryId && !templateId) {
        try {
          const restored = deserialize(sessionState);
          restored.id = undefined;
          setInitialDesign(restored);
          sessionStorage.removeItem(SESSION_KEY);
          setReady(true);
          return;
        } catch {
          sessionStorage.removeItem(SESSION_KEY);
        }
      }

      // Try to load entry/template from Supabase (works only if authenticated)
      const loadId = entryId || templateId;
      if (loadId) {
        try {
          const supabase = createClient();
          const { data } = await supabase
            .from('entries')
            .select('design')
            .eq('id', loadId)
            .single();

          if (data) {
            const design = deserialize(JSON.stringify(data.design));
            if (templateId) {
              design.id = undefined;
              design.forkedFrom = templateId;
            } else {
              design.id = loadId;
            }
            setInitialDesign(design);
          }
        } catch {
          // RLS may block if not authenticated — that's fine, just use default
        }
      }

      setReady(true);
    }
    init();
  }, [templateId, entryId]);

  if (!ready) {
    return <DesignSkeleton />;
  }

  return (
    <div className="h-screen flex flex-col">
      <DesignWorkspace initialDesign={initialDesign} />
    </div>
  );
}

function DesignSkeleton() {
  return (
    <div className="h-screen flex bg-[var(--paper)]">
      <div className="hidden md:block w-[280px] border-r border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-16 bg-[var(--border)] rounded animate-pulse" />
              <div className="h-6 w-full bg-[var(--border)] rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="h-8 border-b border-[var(--border)]" />
        <div className="flex-1 flex items-center justify-center bg-[var(--paper-warm)]">
          <div className="w-[300px] h-[400px] bg-[var(--border)] rounded animate-pulse" />
        </div>
        <div className="h-10 border-t border-[var(--border)]" />
      </div>
    </div>
  );
}

export default function DesignPage() {
  return (
    <Suspense>
      <DesignContent />
    </Suspense>
  );
}
