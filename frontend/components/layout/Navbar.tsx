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
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 px-6 py-3 flex items-center justify-between shadow-2xs">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-xs">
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

      <div className="flex items-center gap-3 sm:gap-4">
        {/* System Online Status */}
        <div className="hidden lg:flex items-center gap-2 bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-emerald-200/60">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>{APP_CONFIG.systemStatus}</span>
        </div>

        {/* Search */}
        <div className="relative hidden md:block w-52">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search claim, vehicle, policy..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-400 transition-colors font-medium"
          />
        </div>

        {/* New Claim button with Auth requirement */}
        <button
          type="button"
          onClick={handleNewClaimClick}
          className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Claim</span>
        </button>

        {/* User Auth & Profile Menu */}
        {user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1 rounded-lg border border-slate-200 bg-slate-50/80 hover:bg-slate-100 transition-all cursor-pointer text-left"
            >
              <div className="w-7 h-7 rounded-md bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
                {user.name ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2) : 'U'}
              </div>
              <div className="hidden sm:block">
                <span className="text-xs font-bold text-slate-900 leading-tight block truncate max-w-[130px]">
                  {user.name}
                </span>
                <span className="text-[10px] text-slate-500 block truncate max-w-[130px]">
                  {user.email}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
            </button>

            {/* Dropdown Menu */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-2 z-50 animate-in fade-in slide-in-from-top-1">
                <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-900">{user.name}</h4>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{user.email}</p>
                </div>

                <div className="px-2 pt-1">
                  <button
                    type="button"
                    onClick={() => { logout(); setDropdownOpen(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors"
          >
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
