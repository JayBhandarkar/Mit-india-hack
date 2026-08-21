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
    <aside className="w-56 shrink-0 bg-white border-r border-slate-200/80 h-full p-3 hidden md:flex md:flex-col justify-between select-none overflow-y-auto">
      <div className="space-y-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1.5 block font-sans">
          Navigation
        </span>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group ${
                isActive
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'}`} />
                <span className="tracking-tight">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* User Session Footer Card */}
      <div className="pt-3 border-t border-slate-100">
        {user ? (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-0.5">
            <div className="text-xs font-bold text-slate-900 truncate font-display">{user.name}</div>
            <div className="text-[10px] text-slate-400 truncate font-sans">{user.email}</div>
          </div>
        ) : (
          <Link
            href="/login"
            className="w-full flex items-center justify-center gap-2 p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-2xs"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="tracking-tight">Sign In</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
