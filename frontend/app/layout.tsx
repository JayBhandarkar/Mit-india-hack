import React from 'react';
import { AuthProvider } from '@/lib/context/AuthContext';
import AppShell from '@/components/layout/AppShell';

export const metadata = {
  title: 'ClaimPilot AI — Motor Insurance Claim Triage & Fraud Engine',
  description: 'AI-assisted motor insurance document verification, fraud risk scoring & repair cost estimation',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full bg-slate-50">
      <head>
        <link rel="stylesheet" href="https://rsms.me/inter/inter.css" />
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="h-full font-sans text-slate-900 bg-[#F8FAFC] antialiased">
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
