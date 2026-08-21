'use client';

import React from 'react';
import Link from 'next/link';
import { Search, Plus } from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants/claims';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-bold text-xs shadow-xs">
            CP
          </div>
          <div>
            <span className="font-bold text-sm text-slate-900 tracking-tight block leading-none">
              {APP_CONFIG.name}
            </span>
            <span className="text-[11px] text-slate-500 font-medium block mt-0.5">
              {APP_CONFIG.subtitle}
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center gap-2 bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-emerald-200/60">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>{APP_CONFIG.systemStatus}</span>
        </div>

        <div className="relative hidden sm:block w-60">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search claim ID, vehicle, or policy..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-400 transition-colors font-medium"
          />
        </div>

        <Link
          href="/submit"
          className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Claim</span>
        </Link>
      </div>
    </header>
  );
}
