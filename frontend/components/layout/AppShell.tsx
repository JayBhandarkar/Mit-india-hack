'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Sidebar from '@/components/layout/Sidebar';
import { useAuth } from '@/lib/context/AuthContext';
import { Loader2, LogIn, UserPlus, Lock } from 'lucide-react';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center">
        {children}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
          CP
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          <span>Authenticating ClaimPilot AI...</span>
        </div>
      </div>
    );
  }

  // If user is not logged in, render the app shell with a friendly Login Required prompt
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Navbar />
        <div className="flex-1 flex">
          <Sidebar />
          <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full flex items-center justify-center">
            <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm p-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto text-indigo-600 shadow-2xs">
                <Lock className="w-7 h-7 text-indigo-600" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Sign In Required
                </h2>
                <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-sm mx-auto">
                  Please sign in with your credentials to access the claims queue, inspect document verifications, and submit motor insurance claims.
                </p>
              </div>

              <div className="pt-2 space-y-2.5">
                <Link
                  href="/login"
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 px-4 rounded-xl shadow-xs transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In to Continue</span>
                </Link>
                <Link
                  href="/register"
                  className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold py-3 px-4 rounded-xl shadow-2xs transition-colors"
                >
                  <UserPlus className="w-4 h-4 text-slate-500" />
                  <span>Create New Account</span>
                </Link>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-400 font-medium flex items-center justify-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>Authentication powered by Supabase Cloud</span>
                </span>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <div className="flex-1 flex">
        <Sidebar />
        <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
