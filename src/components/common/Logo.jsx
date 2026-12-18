import React from 'react';
import { Repeat, GraduationCap, ShieldCheck } from 'lucide-react';

export default function Logo({ dark = false }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white shadow-sm">
        <GraduationCap className="h-5 w-5 text-skyaccent" />
        <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-mint text-white ring-2 ring-white">
          <Repeat className="h-2.5 w-2.5" />
        </span>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`text-lg font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-navy'
          }`}
        >
          Campus<span className="text-skyaccent">Swap</span>
        </span>
        <span
          className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${
            dark ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          <ShieldCheck className="h-3 w-3 text-mint" />
          Student Exchange
        </span>
      </div>
    </div>
  );
}
