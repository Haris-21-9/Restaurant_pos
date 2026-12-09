"use client";

import React from "react";
import { useBranding } from "@/hooks/useBranding";

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  // Uses custom hook to fetch global settings, update tab title, and sync favicon
  useBranding();

  return <>{children}</>;
}

export default BrandingProvider;
