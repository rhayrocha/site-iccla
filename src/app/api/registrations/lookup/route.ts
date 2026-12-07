import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getInternalSupabaseClient } from '@/lib/supabase/internal';
import { onlyDigits } from '@/lib/utils';

const lookupSchema = z.object({
  cpf: z.string().min(11, 'Informe seu CPF.'),
  identifier: z.string().trim().min(3, 'Informe seu e-mail ou código de inscrição.'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = lookupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const cpfDigits = onlyDigits(parsed.data.cpf);
    const identifier = parsed.data.identifier.trim();
    const isEmail = identifier.includes('@');

    const supabase = await getInternalSupabaseClient();

    let query = supabase
      .from('registrations')
      .select(
        'public_token, registration_code, full_name, status, financial_status, cohort_year, created_at, activities(title, short_title, slug)'
      )
      .eq('cpf_digits', cpfDigits)
      .neq('status', 'cancelled')
      .order('created_at', { ascending: false });

    if (isEmail) {
      query = query.ilike('email', identifier.toLowerCase());
    } else {
      query = query.ilike('registration_code', identifier.toUpperCase());
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    if (!data || data.length === 0) {
      return NextResponse.json(
        {
          error:
            'Nenhuma inscrição ativa encontrada com esses dados. Verifique o CPF e o e-mail ou código informado.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      items: data.map((row) => ({
        publicToken: row.public_token,
        registrationCode: row.registration_code,
        fullName: row.full_name,
        status: row.status,
        financialStatus: row.financial_status,
        cohortYear: row.cohort_year,
        activity: row.activities,
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao consultar inscrição.' },
      { status: 500 }
    );
  }
}
