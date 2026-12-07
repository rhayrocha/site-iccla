import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';

const createSessionSchema = z.object({
  activity_id: z.string().uuid(),
  cohort_year: z.number().int().min(2025).max(2040),
  sequence_number: z.number().int().min(1).max(200),
  title: z.string().trim().min(3, 'Informe o título do encontro.'),
  session_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.'),
  starts_at: z.string().min(4),
  ends_at: z.string().nullable().optional(),
  location: z.string().trim().min(2),
  notes: z.string().trim().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff || staff.role !== 'secretaria') {
      return NextResponse.json({ error: 'Acesso restrito à secretaria.' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('activity_sessions')
      .insert({
        activity_id: parsed.data.activity_id,
        cohort_year: parsed.data.cohort_year,
        sequence_number: parsed.data.sequence_number,
        title: parsed.data.title,
        session_date: parsed.data.session_date,
        starts_at: parsed.data.starts_at,
        ends_at: parsed.data.ends_at || null,
        location: parsed.data.location,
        notes: parsed.data.notes || null,
      })
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'Erro ao criar encontro.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ session: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro interno.' },
      { status: 500 }
    );
  }
}
