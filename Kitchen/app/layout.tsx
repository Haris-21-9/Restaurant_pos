import type { Metadata } from "next";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { KitchenBrandingProvider } from "@/components/KitchenBrandingProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kitchen Display System | KDS",
  description: "Enterprise Restaurant Kitchen Display System",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
    shortcut: "/favicon.ico",
    apple: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased dark" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/favicon.ico" />
      </head>
      <body
        className="min-h-full w-full font-sans select-none antialiased"
        suppressHydrationWarning
      >
        <Toaster position="top-right" richColors closeButton />
        <KitchenBrandingProvider>
          <Suspense fallback={null}>{children}</Suspense>
        </KitchenBrandingProvider>
      </body>
    </html>
  );
}
