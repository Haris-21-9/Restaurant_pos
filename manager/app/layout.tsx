import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { SettingsProvider } from '@/context/SettingsContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { PageStyleProvider } from '@/context/PageStyleContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { TodoProvider } from '@/context/TodoContext';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Manager',
  description:
    'Restaurant floor operational supervisor portal for monitoring cashier orders, ticket urgency, and staff shifts in real-time.',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-theme="light"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased light`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full selection:bg-sky-500 selection:text-white"
      >
        <ThemeProvider>
          <PageStyleProvider>
            <SettingsProvider>
              <AuthProvider>
                <NotificationProvider>
                  <TodoProvider>
                    <Suspense fallback={null}>{children}</Suspense>
                  </TodoProvider>
                </NotificationProvider>
              </AuthProvider>
            </SettingsProvider>
          </PageStyleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
