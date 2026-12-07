'use client';

import React, { useEffect, useState } from 'react';
import { ICCLA_INFO } from '@/lib/church-data';

export interface SpecialCountdownItem {
  title: string;
  tag: string;
  desc: string;
  isoDateTime: string;
}

interface CountdownCardProps {
  specialItems?: SpecialCountdownItem[];
}

export function CountdownCard({ specialItems = [] }: CountdownCardProps) {
  const [target, setTarget] = useState<{
    title: string;
    tag: string;
    desc: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  }>({
    title: 'Próximo Culto ICCLA',
    tag: 'Programação Semanal',
    desc: 'Venha adorar e celebrar a Palavra de Deus em comunhão com a família ICCLA.',
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
  });

  useEffect(() => {
    const computeNext = () => {
      const now = new Date();
      const candidates: Array<{
        title: string;
        tag: string;
        desc: string;
        time: number;
      }> = [];

      for (const srv of ICCLA_INFO.weeklyServices) {
        const nextDate = new Date(now);
        const daysAhead = (srv.dayOfWeek - now.getDay() + 7) % 7;
        nextDate.setDate(now.getDate() + daysAhead);
        nextDate.setHours(srv.hour, srv.minute, 0, 0);

        if (nextDate.getTime() <= now.getTime()) {
          nextDate.setDate(nextDate.getDate() + 7);
        }

        candidates.push({
          title: srv.name,
          tag: srv.tag,
          desc: srv.desc,
          time: nextDate.getTime(),
        });
      }

      for (const evt of specialItems) {
        const t = new Date(evt.isoDateTime).getTime();
        if (!Number.isNaN(t) && t > now.getTime()) {
          candidates.push({
            title: evt.title,
            tag: evt.tag,
            desc: evt.desc,
            time: t,
          });
        }
      }

      candidates.sort((a, b) => a.time - b.time);
      const next = candidates[0];
      if (!next) return;

      const diff = Math.max(0, next.time - now.getTime());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTarget({
        title: next.title,
        tag: next.tag,
        desc: next.desc,
        days: String(days).padStart(2, '0'),
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0'),
      });
    };

    computeNext();
    const timer = setInterval(computeNext, 1000);
    return () => clearInterval(timer);
  }, [specialItems]);

  return (
    <div className="relative z-20 -mt-12 sm:-mt-16 max-w-6xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-slate-200/80 p-5 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            {target.tag}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#1f2b45]">{target.title}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{target.desc}</p>
        </div>

        {/* Mobile-safe 4-column grid — never overflows narrow screens */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3 w-full lg:w-auto lg:min-w-[340px]">
          {[
            { value: target.days, label: 'Dias' },
            { value: target.hours, label: 'Horas' },
            { value: target.minutes, label: 'Min' },
            { value: target.seconds, label: 'Seg' },
          ].map((box) => (
            <div
              key={box.label}
              className="bg-[#1f2b45] text-white rounded-xl sm:rounded-2xl py-3 px-2 sm:px-4 text-center shadow-sm border border-white/10"
            >
              <div className="text-xl sm:text-3xl font-bold tabular-nums tracking-tight text-[#f0cb69]">
                {box.value}
              </div>
              <div className="text-[10px] sm:text-xs uppercase tracking-wider text-slate-300 mt-0.5">
                {box.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
