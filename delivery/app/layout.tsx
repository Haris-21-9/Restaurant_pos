import type { Metadata, Viewport } from 'next';
import { DeliveryBrandingProvider } from '../components/DeliveryBrandingProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Delivery',
  description: 'Mobile-first realtime delivery dispatch and tracking terminal',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        {/* Instantaneous theme restoration script to eliminate any hydration flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
              try {
                var stored = localStorage.getItem('delivery_theme');
                var theme = stored === 'dark' ? 'dark' : 'light';
                document.documentElement.setAttribute('data-theme', theme);
              } catch(e) {}
            })();`,
          }}
        />
        {/* Strict Dev Indicators & Overlay Elimination */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
              function removeDevOverlay() {
                var el = document.querySelector('nextjs-portal');
                if (el) el.remove();
                var devTools = document.querySelectorAll('[data-nextjs-dev-tools], [data-nextjs-toast], #next-logo');
                devTools.forEach(function(d){ d.remove(); });
              }
              removeDevOverlay();
              if (typeof MutationObserver !== 'undefined') {
                new MutationObserver(removeDevOverlay).observe(document.documentElement, { childList: true, subtree: true });
              }
            })();`,
          }}
        />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              nextjs-portal,
              [data-nextjs-dev-tools],
              [data-nextjs-toast],
              div[data-nextjs-portal],
              #next-logo,
              #__next-build-watcher,
              [data-nextjs-dev-indicator],
              [data-nextjs-dev-indicator-position],
              div[class*="nextjs-portal"],
              button[data-nextjs-dev-tools-button] {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                position: fixed !important;
                left: -9999px !important;
                bottom: -9999px !important;
                z-index: -9999 !important;
              }
            `,
          }}
        />
      </head>
      <body
        style={{ margin: 0, padding: 0, minHeight: '100vh', backgroundColor: 'var(--bg-primary, #f8fafc)' }}
        suppressHydrationWarning
      >
        <DeliveryBrandingProvider>
          {children}
        </DeliveryBrandingProvider>
      </body>
    </html>
  );
}
