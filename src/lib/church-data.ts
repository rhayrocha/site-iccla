export interface WeeklyService {
  name: string;
  tag: string;
  dayOfWeek: number; // 0 = Domingo ... 6 = Sábado
  hour: number;
  minute: number;
  location: string;
  desc: string;
}

export const ICCLA_INFO = {
  name: 'Igreja Comunidade Cristã Luz da Aurora',
  shortName: 'ICCLA',
  motto: 'Lançando a Rede',
  email: 'sapucai@iccla.com.br',
  whatsappNumber: '5521973203516',
  whatsappFormatted: '(21) 97320-3516',
  formspreeEndpoint: 'https://formspree.io/f/xeedrgpa',
  youtubeUrl: 'https://youtube.com/icclaurora',
  units: {
    jupiara: {
      badge: 'Sede',
      name: 'ICCLA Jupiara',
      addressLine1: 'Rua Jupiara, 6 - Santa Cruz',
      addressLine2: 'Rio de Janeiro - RJ, CEP: 23510-180',
      instagramHandle: '@icclaurora',
      instagramUrl: 'https://instagram.com/icclaurora',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Rua+Jupiara,+6+-+Santa+Cruz,+Rio+de+Janeiro',
      mainSchedule: 'Quintas às 19:00h | Domingos às 19:00h',
      pixKey: '25.358.768/0001-62',
      cnpj: '25.358.768/0001-62',
      beneficiary: 'Igreja Comunidade Crista Luz Da Aurora',
      bankDetails: 'Banco: Conta Digital | Agência: 0001 | Conta: 2014129-9',
      services: [
        {
          timeBadge: 'Quinta • 19:00h',
          title: 'Quinta da Vitória',
          description:
            'Uma noite de clamor pelas famílias, oração e uma mensagem impactante de superação e fé.',
          highlight: false,
        },
        {
          timeBadge: 'Domingo • 19:00h',
          title: 'Culto de Celebração Sede',
          description:
            'Nosso culto principal de celebração na Sede! Um ambiente acolhedor com louvor congregacional e pregação bíblica.',
          highlight: true,
        },
      ],
    },
    sapucai: {
      badge: 'Filial',
      name: 'ICCLA Sapucaí',
      addressLine1: 'Rua Sapucaí, 967 - Santa Cruz',
      addressLine2: 'Rio de Janeiro - RJ, CEP: 23515-080',
      instagramHandle: '@iccla.sapucai',
      instagramUrl: 'https://instagram.com/iccla.sapucai',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Rua+Sapucaí,+967+-+Santa+Cruz,+Rio+de+Janeiro',
      mainSchedule: 'Quartas às 19:00h | Domingos às 08:15h (EBD) e 18:00h',
      pixKey: '25.358.768/0002-43',
      cnpj: '25.358.768/0002-43',
      beneficiary: 'Igreja Comunidade Crista Luz Da Aurora',
      bankDetails: 'Unidade: Rua Sapucaí, 967 - Santa Cruz, RJ',
      pixQrImage: '/assets/PIX.jpeg',
      services: [
        {
          timeBadge: 'Quarta • 19:00h',
          title: 'Quarta da Vitória',
          description:
            'Clamor, quebra de correntes, oração intercessora e busca intensa pelo agir do Espírito Santo.',
          highlight: false,
        },
        {
          timeBadge: 'Domingo • 08:15h',
          title: 'Escola Bíblica Dominical',
          description:
            'Estudo aprofundado, dinâmico e focado no crescimento espiritual sólido para todas as idades.',
          highlight: false,
        },
        {
          timeBadge: 'Domingo • 18:00h',
          title: 'Culto de Celebração',
          description:
            'Grande culto de adoração da nossa filial com comunhão, louvor dinâmico e fortalecimento da fé.',
          highlight: true,
        },
      ],
    },
  },
  weeklyServices: [
    {
      name: 'Quarta da Vitória',
      tag: 'Culto Semanal • Sapucaí',
      dayOfWeek: 3,
      hour: 19,
      minute: 0,
      location: 'ICCLA Sapucaí',
      desc: 'Quarta-feira às 19:00h na Unidade Sapucaí. Noite de oração, quebra de correntes e ministração da Palavra.',
    },
    {
      name: 'Quinta da Vitória',
      tag: 'Culto Semanal • Sede Jupiara',
      dayOfWeek: 4,
      hour: 19,
      minute: 0,
      location: 'Sede Jupiara',
      desc: 'Quinta-feira às 19:00h na Sede Jupiara. Momento de clamor pelas famílias, oração e renovo espiritual.',
    },
    {
      name: 'Escola Bíblica Dominical (EBD)',
      tag: 'Estudo Bíblico • Sapucaí',
      dayOfWeek: 0,
      hour: 8,
      minute: 15,
      location: 'ICCLA Sapucaí',
      desc: 'Domingo às 08:15h na Unidade Sapucaí. Estudo bíblico enriquecedor para toda a família.',
    },
    {
      name: 'Culto de Celebração',
      tag: 'Celebração • Sapucaí',
      dayOfWeek: 0,
      hour: 18,
      minute: 0,
      location: 'ICCLA Sapucaí',
      desc: 'Domingo às 18:00h na Unidade Sapucaí. Grande culto de louvor, adoração congregacional e Palavra.',
    },
    {
      name: 'Culto de Celebração Sede',
      tag: 'Celebração • Sede Jupiara',
      dayOfWeek: 0,
      hour: 19,
      minute: 0,
      location: 'Sede Jupiara',
      desc: 'Domingo às 19:00h na Sede Jupiara. Celebração dominical principal em comunhão na nossa Sede.',
    },
  ] as WeeklyService[],
};
