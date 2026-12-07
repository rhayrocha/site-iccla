import React from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { SessionsAttendanceManager } from '@/components/admin/SessionsAttendanceManager';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import type { Activity, ActivitySession, AttendanceRecord, Registration } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PainelEncontrosPage() {
  const staff = await getAuthenticatedStaff();
  if (!staff) redirect('/painel/login');
  if (staff.role !== 'secretaria') redirect('/painel/portaria');

  const supabase = await createSupabaseServerClient();

  const [
    { data: activitiesData },
    { data: sessionsData },
    { data: regsData },
    { data: attendanceData },
  ] = await Promise.all([
    supabase.from('activities').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('activity_sessions')
      .select('*')
      .order('session_date', { ascending: true })
      .order('starts_at', { ascending: true }),
    supabase
      .from('registrations')
      .select('id, activity_id, cohort_year, full_name, registration_code, status'),
    supabase
      .from('attendance_records')
      .select('*')
      .order('checked_in_at', { ascending: true }),
  ]);

  return (
    <AdminShell staff={staff}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f2b45]">
            Encontros & Listas de Presença
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Cadastre datas de encontros para cada atividade e consulte o histórico completo de
            presença (horário, método utilizado e responsável pela confirmação).
          </p>
        </div>

        <SessionsAttendanceManager
          activities={(activitiesData || []) as Activity[]}
          sessions={(sessionsData || []) as ActivitySession[]}
          registrations={
            (regsData || []) as Pick<
              Registration,
              'id' | 'activity_id' | 'cohort_year' | 'full_name' | 'registration_code' | 'status'
            >[]
          }
          attendance={(attendanceData || []) as AttendanceRecord[]}
        />
      </div>
    </AdminShell>
  );
}
