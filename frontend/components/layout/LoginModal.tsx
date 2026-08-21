'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/context/AuthContext';
import { Lock, LogIn, UserPlus, X } from 'lucide-react';

export default function LoginModal() {
  const { isAuthModalOpen, closeAuthModal } = useAuth();

  if (!isAuthModalOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={closeAuthModal}
    >
      <div 
        className="relative w-full max-w-sm bg-white rounded-2xl border border-slate-200/90 shadow-xl p-6 text-center animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-3.5 right-3.5 text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Clean Compact Icon */}
        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center mx-auto text-slate-700 mb-3 shadow-2xs">
          <Lock className="w-4 h-4 text-slate-700" />
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-1 mb-5">
          <h3 className="text-base font-bold text-slate-900 tracking-tight font-display">
            Sign In Required
          </h3>
          <p className="text-xs text-slate-400 font-normal leading-relaxed max-w-[260px] mx-auto font-sans">
            Please sign in to register claims, upload documents, and run AI verification.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 mb-4">
          <Link
            href="/login"
            onClick={closeAuthModal}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 px-4 rounded-xl shadow-2xs transition-all cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Continue</span>
          </Link>
          <Link
            href="/register"
            onClick={closeAuthModal}
            className="w-full flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold py-2.5 px-4 rounded-xl transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-slate-500" />
            <span>Create New Account</span>
          </Link>
        </div>

        {/* Minimal Footer */}
        <div className="pt-3 border-t border-slate-100">
          <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 font-normal font-sans">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Secured with Supabase Auth</span>
          </div>
        </div>
      </div>
    </div>
  );
}
