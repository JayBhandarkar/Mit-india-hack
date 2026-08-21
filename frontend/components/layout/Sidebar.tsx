'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FileText, PlusCircle, FileCheck2, Calculator, LogIn } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

const navItems = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Claims Queue', href: '/claims', icon: FileText },
  { label: 'Submit Claim', href: '/submit', icon: PlusCircle },
  { label: 'Document Verification', href: '/verification', icon: FileCheck2 },
  { label: 'Cost Estimation', href: '/estimation', icon: Calculator },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <aside className="w-60 bg-white border-r border-slate-200 min-h-[calc(100vh-53px)] p-3 hidden md:flex md:flex-col justify-between select-none">
      <div className="space-y-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 block">
          Navigation
        </span>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* User Session Footer Card */}
      <div className="pt-4 border-t border-slate-100">
        {user ? (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="text-xs font-bold text-slate-900 truncate">{user.name}</div>
            <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
          </div>
        ) : (
          <Link
            href="/login"
            className="w-full flex items-center justify-center gap-2 p-2.5 rounded-lg bg-indigo-50 border border-indigo-200/70 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
