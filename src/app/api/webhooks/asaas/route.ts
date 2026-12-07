import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { getInternalSupabaseClient } from '@/lib/supabase/internal';
import { processAsaasWebhookPayload } from '@/lib/registration-payments';

function safeTokensMatch(expected: string, received: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
    if (expectedToken) {
      const receivedToken = (request.headers.get('asaas-access-token') || '').trim();
      if (!receivedToken || !safeTokensMatch(expectedToken, receivedToken)) {
        return NextResponse.json({ error: 'Token de webhook inválido.' }, { status: 401 });
      }
    }

    const payload = (await request.json()) as Record<string, unknown>;
    if (!payload || typeof payload !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const supabase = await getInternalSupabaseClient();
    const result = await processAsaasWebhookPayload(supabase, payload);

    return NextResponse.json({
      received: true,
      duplicate: Boolean(result.duplicate),
      matchedPaymentId: result.matchedPaymentId ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao processar webhook.' },
      { status: 500 }
    );
  }
}
