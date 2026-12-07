import React from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { PaymentsManager, type AdminPaymentItem } from '@/components/admin/PaymentsManager';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import type { Activity, PaymentRecord, Registration } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PainelPagamentosPage() {
  const staff = await getAuthenticatedStaff();
  if (!staff) redirect('/painel/login');
  if (staff.role !== 'secretaria') redirect('/painel/portaria');

  const supabase = await createSupabaseServerClient();

  const [{ data: activitiesData }, { data: regsData }, { data: paymentsData }] = await Promise.all([
    supabase.from('activities').select('*').order('sort_order', { ascending: true }),
    supabase.from('registrations').select('id, full_name, registration_code, public_token'),
    supabase
      .from('payments')
      .select('*')
      .order('due_date', { ascending: true })
      .order('installment_number', { ascending: true }),
  ]);

  const regMap = new Map(
    ((regsData || []) as Pick<
      Registration,
      'id' | 'full_name' | 'registration_code' | 'public_token'
    >[]).map((r) => [r.id, r])
  );

  const enrichedPayments: AdminPaymentItem[] = ((paymentsData || []) as PaymentRecord[]).map(
    (p) => {
      const reg = regMap.get(p.registration_id);
      return {
        ...p,
        participant_name: reg?.full_name || 'Participante',
        registration_code: reg?.registration_code || '—',
        public_token: reg?.public_token || '',
      };
    }
  );

  return (
    <AdminShell staff={staff}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
            Pagamentos, Mensalidades e Apostilas
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Acompanhe todas as cobranças integradas ao Asaas, mensalidades do Seminário de Líderes e
            atualizações recebidas via webhook.
          </p>
        </div>

        <PaymentsManager
          activities={(activitiesData || []) as Activity[]}
          payments={enrichedPayments}
        />
      </div>
    </AdminShell>
  );
}
