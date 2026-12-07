import React from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { AllowedCpfsManager } from '@/components/admin/AllowedCpfsManager';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import type { Activity, ActivityAllowedCpf, Registration } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PainelLiberacoesPage() {
  const staff = await getAuthenticatedStaff();
  if (!staff) redirect('/painel/login');
  if (staff.role !== 'secretaria') redirect('/painel/portaria');

  const supabase = await createSupabaseServerClient();

  const [{ data: activitiesData }, { data: allowedData }, { data: regsData }] = await Promise.all([
    supabase.from('activities').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('activity_allowed_cpfs')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('registrations')
      .select('id, activity_id, cohort_year, cpf_digits, registration_code, full_name, status'),
  ]);

  return (
    <AdminShell staff={staff}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
            CPFs Liberados para Inscrição
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Gerencie a lista de participantes selecionados autorizados a se inscrever no ECCLA (ou
            em qualquer atividade configurada como restrita).
          </p>
        </div>

        <AllowedCpfsManager
          activities={(activitiesData || []) as Activity[]}
          allowedCpfs={(allowedData || []) as ActivityAllowedCpf[]}
          registrations={
            (regsData || []) as Pick<
              Registration,
              | 'id'
              | 'activity_id'
              | 'cohort_year'
              | 'cpf_digits'
              | 'registration_code'
              | 'full_name'
              | 'status'
            >[]
          }
        />
      </div>
    </AdminShell>
  );
}
