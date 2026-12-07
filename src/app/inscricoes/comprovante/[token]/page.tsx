import React from 'react';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { ParticipantTicketClient } from '@/components/inscricoes/ParticipantTicketClient';

export const metadata: Metadata = {
  title: 'Comprovante de Inscrição & QR Code',
  robots: { index: false, follow: false },
};

export default async function ComprovantePage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader solid />
      <main className="flex-1 pt-28 pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <ParticipantTicketClient token={token} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
