import React from 'react';
import { AuthProvider } from '@/lib/context/AuthContext';
import AppShell from '@/components/layout/AppShell';

export const metadata = {
  title: 'ClaimPilot AI — Motor Insurance Claim Triage & Operations Console',
  description: 'AI-assisted motor insurance document verification, OCR parameter extraction, and damage cost estimation',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full bg-slate-50">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script src="https://cdn.tailwindcss.com"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              tailwind.config = {
                theme: {
                  extend: {
                    fontFamily: {
                      sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
                      display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
                      mono: ['"JetBrains Mono"', 'monospace'],
                    },
                    boxShadow: {
                      '2xs': '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
                      'xs': '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
                    }
                  }
                }
              }
            `,
          }}
        />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              body {
                font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11';
                -webkit-font-smoothing: antialiased;
                -moz-osx-font-smoothing: grayscale;
                text-rendering: optimizeLegibility;
              }
              .font-tabular {
                font-variant-numeric: tabular-nums;
              }
              /* Custom scrollbars */
              ::-webkit-scrollbar {
                width: 6px;
                height: 6px;
              }
              ::-webkit-scrollbar-track {
                background: transparent;
              }
              ::-webkit-scrollbar-thumb {
                background: #cbd5e1;
                border-radius: 9999px;
              }
              ::-webkit-scrollbar-thumb:hover {
                background: #94a3b8;
              }
            `,
          }}
        />
      </head>
      <body className="h-full font-sans text-slate-900 bg-[#F8FAFC] antialiased selection:bg-slate-900 selection:text-white">
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
