import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, getAuthenticatedStaff } from '@/lib/supabase/server';
import { isValidCPF, onlyDigits } from '@/lib/utils';

const addAllowedCpfSchema = z.object({
  activityId: z.string().uuid(),
  cohortYear: z.number().int().min(2025).max(2040),
  mode: z.enum(['single', 'bulk']).default('single'),
  cpf: z.string().optional(),
  participantName: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(300).optional(),
  bulkText: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const staff = await getAuthenticatedStaff();
    if (!staff || staff.role !== 'secretaria') {
      return NextResponse.json({ error: 'Acesso restrito à secretaria.' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = addAllowedCpfSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
    }

    const { activityId, cohortYear, mode } = parsed.data;
    const rowsToInsert: Array<{
      activity_id: string;
      cohort_year: number;
      cpf_digits: string;
      participant_name: string | null;
      notes: string | null;
      added_by: string;
    }> = [];
    const invalidEntries: string[] = [];

    if (mode === 'single') {
      const digits = onlyDigits(parsed.data.cpf || '');
      if (!isValidCPF(digits)) {
        return NextResponse.json({ error: 'Informe um CPF válido.' }, { status: 400 });
      }
      rowsToInsert.push({
        activity_id: activityId,
        cohort_year: cohortYear,
        cpf_digits: digits,
        participant_name: parsed.data.participantName || null,
        notes: parsed.data.notes || null,
        added_by: staff.userId,
      });
    } else {
      const lines = (parsed.data.bulkText || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length === 0) {
        return NextResponse.json(
          { error: 'Cole ao menos um CPF (um por linha).' },
          { status: 400 }
        );
      }

      const seen = new Set<string>();
      for (const line of lines) {
        // Accept formats like "123.456.789-01" or "123.456.789-01; Nome Completo" or "12345678901 - Nome"
        const parts = line.split(/[;,|]/);
        const rawCpf = parts[0] || '';
        const digits = onlyDigits(rawCpf);
        const maybeName =
          parts.slice(1).join(' ').trim() ||
          line.replace(/[\d.\-\/\s]+/, '').trim() ||
          null;

        if (!isValidCPF(digits)) {
          invalidEntries.push(line);
          continue;
        }
        if (seen.has(digits)) continue;
        seen.add(digits);

        rowsToInsert.push({
          activity_id: activityId,
          cohort_year: cohortYear,
          cpf_digits: digits,
          participant_name: maybeName && maybeName.length >= 2 ? maybeName : null,
          notes: null,
          added_by: staff.userId,
        });
      }

      if (rowsToInsert.length === 0) {
        return NextResponse.json(
          {
            error: 'Nenhum CPF válido encontrado na lista informada.',
            invalidEntries,
          },
          { status: 400 }
        );
      }
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('activity_allowed_cpfs').upsert(rowsToInsert, {
      onConflict: 'activity_id,cohort_year,cpf_digits',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      savedCount: rowsToInsert.length,
      invalidEntries,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao liberar CPF.' },
      { status: 500 }
    );
  }
}
