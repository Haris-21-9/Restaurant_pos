import type { ReactNode } from "react";

// Opt this segment out of instant-navigation validation as instructed by Next.js
export const instant = false;

export default function LoginLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

