import React from 'react';
import Navbar from '@/components/layout/Navbar';
import Sidebar from '@/components/layout/Sidebar';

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
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <div className="flex-1 flex">
            <Sidebar />
            <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
