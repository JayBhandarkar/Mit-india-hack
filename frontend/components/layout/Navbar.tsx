'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Plus, LogOut, ChevronDown } from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants/claims';
import { useAuth } from '@/lib/context/AuthContext';

export default function Navbar() {
  const router = useRouter();
  const { user, logout, requireAuth } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleNewClaimClick = (e: React.MouseEvent) => {
    e.preventDefault();
    requireAuth(() => {
      router.push('/submit');
    });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200/80 px-6 py-2.5 flex items-center justify-between transition-all">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-7 h-7 rounded-lg bg-slate-900 flex items-center justify-center text-white font-bold text-xs shadow-2xs tracking-tight">
            CP
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm text-slate-900 tracking-tight leading-none">
                {APP_CONFIG.name}
              </span>
              <span className="text-[10px] font-medium text-slate-400 font-mono">
                v2.5
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-normal block mt-0.5 font-sans">
              {APP_CONFIG.subtitle}
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        {/* Search Input */}
        <div className="relative hidden md:block w-56">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search claim, vehicle, DL..."
            className="w-full pl-8 pr-10 py-1.5 text-xs bg-slate-50 border border-slate-200/80 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all font-normal"
          />
          <kbd className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[9px] font-semibold text-slate-400 bg-white border border-slate-200 px-1 py-0.2 rounded">
            ⌘K
          </kbd>
        </div>

        {/* New Claim button */}
        <button
          type="button"
          onClick={handleNewClaimClick}
          className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg shadow-2xs transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="tracking-tight">New Claim</span>
        </button>

        {/* User Auth & Profile Menu */}
        {user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-all cursor-pointer text-left"
            >
              <div className="w-6 h-6 rounded-md bg-slate-800 text-white flex items-center justify-center text-xs font-bold font-mono">
                {user.name ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2) : 'U'}
              </div>
              <div className="hidden sm:block">
                <span className="text-xs font-bold text-slate-900 leading-tight block truncate max-w-[120px] font-display">
                  {user.name}
                </span>
                <span className="text-[10px] text-slate-400 block truncate max-w-[120px] font-sans">
                  {user.email}
                </span>
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
            </button>

            {/* Dropdown Menu */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-md py-1.5 z-50 animate-in fade-in slide-in-from-top-1">
                <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-900 font-display">{user.name}</h4>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5 font-sans">{user.email}</p>
                </div>

                <div className="px-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => { logout(); setDropdownOpen(false); }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg shadow-2xs transition-colors"
          >
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
