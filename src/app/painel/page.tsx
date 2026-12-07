import React from 'react';
import { redirect } from 'next/navigation';
import { Users, CheckCircle2, Clock, CalendarCheck2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  RegistrationsManager,
  type AdminRegistrationItem,
} from '@/components/admin/RegistrationsManager';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import { formatCurrencyBRL } from '@/lib/utils';
import type { Activity, AttendanceRecord, PaymentRecord, Registration } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PainelSecretariaHomePage() {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    redirect('/painel/login');
  }
  if (staff.role !== 'secretaria') {
    redirect('/painel/portaria');
  }

  const supabase = await createSupabaseServerClient();

  const [
    { data: activitiesData },
    { data: registrationsData },
    { data: paymentsData },
    { data: attendanceData },
  ] = await Promise.all([
    supabase.from('activities').select('*').order('sort_order', { ascending: true }),
    supabase.from('registrations').select('*').order('created_at', { ascending: false }),
    supabase
      .from('payments')
      .select('id, registration_id, amount_cents, status')
      .neq('status', 'cancelled'),
    supabase.from('attendance_records').select('id, registration_id'),
  ]);

  const activities = (activitiesData || []) as Activity[];
  const registrations = (registrationsData || []) as Registration[];
  const payments = (paymentsData || []) as Pick<
    PaymentRecord,
    'id' | 'registration_id' | 'amount_cents' | 'status'
  >[];
  const attendance = (attendanceData || []) as Pick<AttendanceRecord, 'id' | 'registration_id'>[];

  const attCountByReg = new Map<string, number>();
  for (const a of attendance) {
    attCountByReg.set(a.registration_id, (attCountByReg.get(a.registration_id) || 0) + 1);
  }

  const paidCountByReg = new Map<string, number>();
  const totalCountByReg = new Map<string, number>();
  let totalReceivedCents = 0;

  for (const p of payments) {
    totalCountByReg.set(p.registration_id, (totalCountByReg.get(p.registration_id) || 0) + 1);
    if (p.status === 'paid') {
      paidCountByReg.set(p.registration_id, (paidCountByReg.get(p.registration_id) || 0) + 1);
      totalReceivedCents += p.amount_cents;
    }
  }

  const enrichedRegistrations: AdminRegistrationItem[] = registrations.map((r) => ({
    ...r,
    attendance_count: attCountByReg.get(r.id) || 0,
    paid_charges_count: paidCountByReg.get(r.id) || 0,
    total_charges_count: totalCountByReg.get(r.id) || 0,
  }));

  const activeRegs = registrations.filter((r) => r.status !== 'cancelled');
  const confirmedFinancialRegs = activeRegs.filter(
    (r) => r.financial_status === 'paid' || r.financial_status === 'partial'
  );

  return (
    <AdminShell staff={staff}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
            Painel Administrativo — Secretaria
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Acompanhe inscritos por atividade, situação de pagamentos e frequência nos encontros.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total de Inscritos</span>
              <Users className="w-4 h-4 text-[#1f2b45]" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
              {activeRegs.length}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Pagamentos em Dia</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-emerald-700">
              {confirmedFinancialRegs.length}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total Recebido</span>
              <Clock className="w-4 h-4 text-[#c99b2e]" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-[#1f2b45]">
              {formatCurrencyBRL(totalReceivedCents)}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Presenças Registradas</span>
              <CalendarCheck2 className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
              {attendance.length}
            </div>
          </div>
        </div>

        <RegistrationsManager
          activities={activities}
          registrations={enrichedRegistrations}
        />
      </div>
    </AdminShell>
  );
}
