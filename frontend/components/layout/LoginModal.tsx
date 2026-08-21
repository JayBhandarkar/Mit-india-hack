'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/context/AuthContext';
import { Lock, LogIn, UserPlus, X } from 'lucide-react';

export default function LoginModal() {
  const { isAuthModalOpen, closeAuthModal } = useAuth();

  if (!isAuthModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-5 animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          aria-label="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon */}
        <div className="w-13 h-13 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto text-indigo-600 shadow-2xs">
          <Lock className="w-6 h-6 text-indigo-600" />
        </div>

        {/* Header */}
        <div className="text-center space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
            Sign In Required
          </h3>
          <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-sm mx-auto">
            Please sign in or create an account to register claims, upload document scans, and perform AI verification.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-2">
          <Link
            href="/login"
            onClick={closeAuthModal}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 px-4 rounded-xl shadow-xs transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Continue</span>
          </Link>
          <Link
            href="/register"
            onClick={closeAuthModal}
            className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold py-3 px-4 rounded-xl shadow-2xs transition-colors"
          >
            <UserPlus className="w-4 h-4 text-slate-500" />
            <span>Create New Account</span>
          </Link>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-slate-100 text-center">
          <span className="text-[11px] text-slate-400 font-medium inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Authentication powered by Supabase Cloud</span>
          </span>
        </div>
      </div>
    </div>
  );
}
