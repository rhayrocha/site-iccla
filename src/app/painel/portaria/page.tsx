import React from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { PortariaWorkspace, type SessionOption } from '@/components/attendance/PortariaWorkspace';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import type { Activity, ActivitySession } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PortariaPage(props: {
  searchParams: Promise<{ session?: string }>;
}) {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    redirect('/painel/login');
  }

  const { session: initialSessionId } = await props.searchParams;
  const supabase = await createSupabaseServerClient();

  const [{ data: activitiesData }, { data: sessionsData }] = await Promise.all([
    supabase.from('activities').select('id, title, short_title'),
    supabase
      .from('activity_sessions')
      .select('*')
      .order('session_date', { ascending: true })
      .order('starts_at', { ascending: true }),
  ]);

  const activitiesMap = new Map(
    ((activitiesData || []) as Pick<Activity, 'id' | 'title' | 'short_title'>[]).map((a) => [
      a.id,
      a,
    ])
  );

  const sessionOptions: SessionOption[] = ((sessionsData || []) as ActivitySession[]).map((s) => {
    const act = activitiesMap.get(s.activity_id);
    return {
      ...s,
      activity_title: act?.title || 'Atividade ICCLA',
      activity_short_title: act?.short_title || 'ICCLA',
    };
  });

  return (
    <AdminShell staff={staff}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
            Portaria & Controle de Presença
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Selecione o encontro abaixo para escanear o QR Code individual do participante (padrão),
            exibir o QR Code do encontro na entrada ou registrar presença manual.
          </p>
        </div>

        <PortariaWorkspace sessions={sessionOptions} initialSessionId={initialSessionId} />
      </div>
    </AdminShell>
  );
}
