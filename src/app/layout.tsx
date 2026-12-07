import type { Metadata, Viewport } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Igreja Comunidade Cristã Luz da Aurora | ICCLA',
    template: '%s | ICCLA — Luz da Aurora',
  },
  description:
    'Igreja Comunidade Cristã Luz da Aurora (ICCLA) — Lançando a Rede. Sede Jupiara e filial Sapucaí em Santa Cruz, Rio de Janeiro. Cultos, ECCLA, Seminário de Líderes, inscrições e comunhão em família.',
  icons: {
    icon: '/assets/logo-branca.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1f2b45',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${playfair.variable} ${jakarta.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[#d6ad3d]/25 selection:text-[#1f2b45]">
        {children}
      </body>
    </html>
  );
}
