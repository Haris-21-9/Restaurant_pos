import { resolveBrandAssetUrl } from "../brandAsset";

/**
 * Theme management for Sidebar, Navbar, Cards, Graphs, AI Color Schemes, and Dashboard Layout
 */

export interface ThemeConfig {
  sidebarTheme: string;
  sidebarColor: string;
  navbarBg: string;
  navbarBorder: string;
  navbarText: string;
  cardBg: string;
  cardBorder: string;
  cardForeground: string;
  graphPrimary: string;
  graphSecondary: string;
  dashboardColor: string;
  radius: string;
  autoManaged: boolean;
  landmarkBg: boolean;
  themeMode: "System" | "Light" | "Dark";
}

export const sidebarColorsRow1 = [
  { name: "Royal Blue", color: "#2563eb" },
  { name: "Purple", color: "#8b5cf6" },
  { name: "Emerald Green", color: "#10b981" },
  { name: "Vibrant Orange", color: "#f97316" },
  { name: "Crimson Red", color: "#ef4444" },
  { name: "Teal", color: "#14b8a6" },
  { name: "Indigo", color: "#6366f1" },
  { name: "Hot Pink", color: "#ec4899" },
  { name: "Slate Gear", color: "#334155", isCustom: true },
];

export const sidebarColorsRow2 = [
  { name: "Sky Blue", color: "#0ea5e9" },
  { name: "Lime Green", color: "#84cc16" },
  { name: "Golden Amber", color: "#eab308" },
  { name: "Cyan", color: "#06b6d4" },
  { name: "Mint Green", color: "#10b981" },
  { name: "Ocean Blue", color: "#3b82f6" },
  { name: "Dark Rose", color: "#be123c" },
  { name: "Coral Orange", color: "#f97316" },
];

export const navbarColorPresets = [
  { name: "Default Dark Slate", bg: "#090d16", border: "#1e293b", text: "#f8fafc" },
  { name: "Midnight Obsidian", bg: "#020617", border: "#0f172a", text: "#f8fafc" },
  { name: "Deep Indigo Tint", bg: "#0c1024", border: "#1e264a", text: "#f1f5f9" },
  { name: "Emerald Night", bg: "#041611", border: "#0a3528", text: "#f1f5f9" },
  { name: "Clean Crisp Light", bg: "#ffffff", border: "#e2e8f0", text: "#0f172a" },
  { name: "Warm Cream Light", bg: "#faf8f5", border: "#e7e2d9", text: "#1c1917" },
  {
    name: "Translucent Glass",
    bg: "rgba(15, 23, 42, 0.85)",
    border: "rgba(255, 255, 255, 0.1)",
    text: "#ffffff",
  },
];

export const cardColorPresets = [
  { name: "Dark Slate (Standard)", bg: "#111827", border: "#1e293b", fg: "#f8fafc" },
  { name: "Midnight Charcoal", bg: "#0a0f1d", border: "#162035", fg: "#f8fafc" },
  { name: "Deep Sapphire Card", bg: "#0e1629", border: "#1b2b4d", fg: "#f1f5f9" },
  { name: "Emerald Velvet Card", bg: "#081d17", border: "#113c31", fg: "#ecfdf5" },
  { name: "Pure White (Light)", bg: "#ffffff", border: "#e2e8f0", fg: "#0f172a" },
  { name: "Subtle Slate Tint", bg: "#f8fafc", border: "#e2e8f0", fg: "#0f172a" },
  {
    name: "Translucent Glass",
    bg: "rgba(17, 24, 39, 0.75)",
    border: "rgba(255, 255, 255, 0.08)",
    fg: "#ffffff",
  },
];

export const graphColorPresets = [
  { name: "Electric Indigo & Fuchsia", primary: "#6366f1", secondary: "#d946ef" },
  { name: "Emerald Laser & Cyan", primary: "#10b981", secondary: "#06b6d4" },
  { name: "Sunset Amber & Crimson", primary: "#f59e0b", secondary: "#ef4444" },
  { name: "Royal Violet & Rose", primary: "#8b5cf6", secondary: "#f43f5e" },
  { name: "Ocean Cyan & Sky Blue", primary: "#06b6d4", secondary: "#3b82f6" },
  { name: "Neon Green & Gold", primary: "#22c55e", secondary: "#eab308" },
  { name: "Hot Pink & Coral", primary: "#ec4899", secondary: "#fb923c" },
  { name: "Titanium Ice & Slate", primary: "#38bdf8", secondary: "#94a3b8" },
];

export const radiusPresets = [
  { name: "Sharp (4px)", value: "0.25rem", label: "4px" },
  { name: "Compact (8px)", value: "0.5rem", label: "8px" },
  { name: "Balanced (10px)", value: "0.625rem", label: "10px" },
  { name: "Rounded (14px)", value: "0.875rem", label: "14px" },
  { name: "Ultra Pill (18px)", value: "1.125rem", label: "18px" },
];

export const dashboardColors = [
  { name: "Royal Blue", color: "#2563eb" },
  { name: "Indigo Brand", color: "#6366f1" },
  { name: "Purple Violet", color: "#8b5cf6" },
  { name: "Emerald Green", color: "#10b981" },
  { name: "Vibrant Orange", color: "#f97316" },
  { name: "Crimson Red", color: "#ef4444" },
  { name: "Teal Cyan", color: "#0d9488" },
  { name: "Rose Red", color: "#f43f5e" },
  { name: "Golden Amber", color: "#f59e0b" },
  { name: "Dark Slate", color: "#334155" },
];

export interface AiScheme {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  sidebarTheme: string;
  sidebarColor: string;
  navbarBg: string;
  navbarBorder: string;
  navbarText: string;
  cardBg: string;
  cardBorder: string;
  cardForeground: string;
  graphPrimary: string;
  graphSecondary: string;
  dashboardColor: string;
  previewGradient: string;
}

export const aiColorSchemes: AiScheme[] = [
  {
    id: "cyber-indigo",
    name: "Cyber Indigo AI",
    tagline: "Deep space indigo with vivid violet glows & cybernetic neon",
    badge: "Popular AI",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#6366f1",
    navbarBg: "#090d16",
    navbarBorder: "#1e293b",
    navbarText: "#f8fafc",
    cardBg: "#0e1424",
    cardBorder: "#1d2744",
    cardForeground: "#f8fafc",
    graphPrimary: "#6366f1",
    graphSecondary: "#a855f7",
    dashboardColor: "#6366f1",
    previewGradient: "linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #090d16 100%)",
  },
  {
    id: "emerald-velocity",
    name: "Emerald Velocity AI",
    tagline: "High-contrast botanical emerald with glowing mint charts",
    badge: "Eco Fresh",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#10b981",
    navbarBg: "#03140e",
    navbarBorder: "#0b3527",
    navbarText: "#f0fdf4",
    cardBg: "#081c15",
    cardBorder: "#123f31",
    cardForeground: "#f0fdf4",
    graphPrimary: "#10b981",
    graphSecondary: "#06b6d4",
    dashboardColor: "#10b981",
    previewGradient: "linear-gradient(135deg, #10b981 0%, #06b6d4 50%, #03140e 100%)",
  },
  {
    id: "sunset-amber",
    name: "Sunset Amber AI",
    tagline: "Warm golden amber paired with rich espresso dark cards",
    badge: "Warm Luxury",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#f59e0b",
    navbarBg: "#140c03",
    navbarBorder: "#2e1c07",
    navbarText: "#fffbeb",
    cardBg: "#1c1206",
    cardBorder: "#3d260c",
    cardForeground: "#fffbeb",
    graphPrimary: "#f59e0b",
    graphSecondary: "#ef4444",
    dashboardColor: "#f59e0b",
    previewGradient: "linear-gradient(135deg, #f59e0b 0%, #ef4444 50%, #140c03 100%)",
  },
  {
    id: "royal-amethyst",
    name: "Royal Amethyst AI",
    tagline: "Regal purple tones with deep plum card surfaces & vibrant pink graphs",
    badge: "Royal Elegance",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#8b5cf6",
    navbarBg: "#0f091c",
    navbarBorder: "#241642",
    navbarText: "#faf5ff",
    cardBg: "#170e2b",
    cardBorder: "#301c59",
    cardForeground: "#faf5ff",
    graphPrimary: "#8b5cf6",
    graphSecondary: "#ec4899",
    dashboardColor: "#8b5cf6",
    previewGradient: "linear-gradient(135deg, #8b5cf6 0%, #ec4899 50%, #0f091c 100%)",
  },
  {
    id: "ocean-cyan",
    name: "Ocean Cyan AI",
    tagline: "Deep marine cyan with electric sky blue surges and dark azure cards",
    badge: "Ultra Crisp",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#06b6d4",
    navbarBg: "#04121a",
    navbarBorder: "#0b2b3d",
    navbarText: "#ecfeff",
    cardBg: "#091c28",
    cardBorder: "#123951",
    cardForeground: "#ecfeff",
    graphPrimary: "#06b6d4",
    graphSecondary: "#3b82f6",
    dashboardColor: "#06b6d4",
    previewGradient: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #04121a 100%)",
  },
  {
    id: "crimson-velvet",
    name: "Crimson Velvet AI",
    tagline: "Bold fiery crimson with warm ember highlights and obsidian base",
    badge: "High Energy",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#ef4444",
    navbarBg: "#140507",
    navbarBorder: "#2e0e13",
    navbarText: "#fef2f2",
    cardBg: "#1d090d",
    cardBorder: "#3d141b",
    cardForeground: "#fef2f2",
    graphPrimary: "#ef4444",
    graphSecondary: "#f97316",
    dashboardColor: "#ef4444",
    previewGradient: "linear-gradient(135deg, #ef4444 0%, #f97316 50%, #140507 100%)",
  },
  {
    id: "midnight-neon",
    name: "Midnight Neon AI",
    tagline: "Pure pitch black with hyper-vibrant aqua and ultraviolet charts",
    badge: "Futuristic",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#00f5d4",
    navbarBg: "#010409",
    navbarBorder: "#161b22",
    navbarText: "#f0f6fc",
    cardBg: "#0d1117",
    cardBorder: "#21262d",
    cardForeground: "#f0f6fc",
    graphPrimary: "#00f5d4",
    graphSecondary: "#7b2cbf",
    dashboardColor: "#00f5d4",
    previewGradient: "linear-gradient(135deg, #00f5d4 0%, #7b2cbf 50%, #010409 100%)",
  },
  {
    id: "monochrome-luxe",
    name: "Monochrome Luxe AI",
    tagline: "Clean slate gray with frosted platinum borders & ice-blue needles",
    badge: "Minimalist",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: "#38bdf8",
    navbarBg: "#0f172a",
    navbarBorder: "#1e293b",
    navbarText: "#f8fafc",
    cardBg: "#1e293b",
    cardBorder: "#334155",
    cardForeground: "#f8fafc",
    graphPrimary: "#38bdf8",
    graphSecondary: "#94a3b8",
    dashboardColor: "#38bdf8",
    previewGradient: "linear-gradient(135deg, #38bdf8 0%, #94a3b8 50%, #0f172a 100%)",
  },
];

// Helper: HSL to HEX and HEX to HSL
function hexToHsl(hex: string): { h: number; s: number; l: number } {
  let c = hex.replace("#", "");
  if (c.length === 3)
    c = c
      .split("")
      .map((x) => x + x)
      .join("");
  const r = parseInt(c.substring(0, 2), 16) / 255 || 0;
  const g = parseInt(c.substring(2, 4), 16) / 255 || 0;
  const b = parseInt(c.substring(4, 6), 16) / 255 || 0;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h = Math.round(h * 60);
  }
  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * AI Harmonious Scheme Generator
 * Uses color harmony mathematics to auto-calculate cohesive sidebar, navbar, cards, and graph colors
 */
export function generateHarmoniousAiTheme(seedHex?: string): AiScheme {
  const baseHex = seedHex || hslToHex(Math.floor(Math.random() * 360), 85, 55);
  const { h } = hexToHsl(baseHex);

  const primaryAccent = baseHex;
  const secondaryAccent = hslToHex((h + 40) % 360, 85, 55);
  const triadicAccent = hslToHex((h + 180) % 360, 80, 60);

  // Deep dark backgrounds tinted with base hue for modern aesthetic
  const sidebarBg = hslToHex(h, 30, 4);
  const navbarBg = hslToHex(h, 28, 6);
  const navbarBorder = hslToHex(h, 30, 16);
  const cardBg = hslToHex(h, 26, 9);
  const cardBorder = hslToHex(h, 28, 19);

  return {
    id: `ai-gen-${Date.now()}`,
    name: `AI Harmonized (${primaryAccent.toUpperCase()})`,
    tagline: "Mathematically balanced harmony generated by AI algorithms",
    badge: "AI Generated",
    sidebarTheme: "Dark Sidebar",
    sidebarColor: primaryAccent,
    navbarBg,
    navbarBorder,
    navbarText: "#f8fafc",
    cardBg,
    cardBorder,
    cardForeground: "#f8fafc",
    graphPrimary: primaryAccent,
    graphSecondary: secondaryAccent,
    dashboardColor: primaryAccent,
    previewGradient: `linear-gradient(135deg, ${primaryAccent} 0%, ${secondaryAccent} 50%, ${sidebarBg} 100%)`,
  };
}

export function applySidebarTheme(theme: string, color: string) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;

  if (!theme) {
    root.removeAttribute("data-sidebar-theme");
    root.style.removeProperty("--sidebar-color");
    root.style.removeProperty("--sidebar-color-rgb");
    root.style.removeProperty("--sidebar-bg");
    root.style.removeProperty("--sidebar-border");
    root.style.removeProperty("--sidebar-brand-bg");
    root.style.removeProperty("--sidebar-brand-text");
    root.style.removeProperty("--sidebar-nav-label");
    root.style.removeProperty("--sidebar-text");
    root.style.removeProperty("--sidebar-text-hover");
    root.style.removeProperty("--sidebar-hover-bg");
    root.style.removeProperty("--sidebar-footer-bg");
    root.style.removeProperty("--sidebar-card-bg");
    root.style.removeProperty("--sidebar-card-text");
    root.style.removeProperty("--sidebar-card-border");
    root.style.removeProperty("--sidebar-active-bg");
    root.style.removeProperty("--sidebar-active-text");
    root.style.removeProperty("--sidebar-active-border");
    root.style.removeProperty("--sidebar-active-icon");
    return;
  }

  root.style.setProperty("--sidebar-color", color);

  const hex = color.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16) || 37;
  const g = parseInt(hex.substring(2, 4), 16) || 99;
  const b = parseInt(hex.substring(4, 6), 16) || 235;
  root.style.setProperty("--sidebar-color-rgb", `${r}, ${g}, ${b}`);

  if (theme === "Light Sidebar") {
    root.setAttribute("data-sidebar-theme", "light");
    root.style.setProperty("--sidebar-bg", "#ffffff");
    root.style.setProperty("--sidebar-border", "#e2e8f0");
    root.style.setProperty("--sidebar-brand-bg", "#ffffff");
    root.style.setProperty("--sidebar-brand-text", "#0f172a");
    root.style.setProperty("--sidebar-nav-label", "#64748b");
    root.style.setProperty("--sidebar-text", "#475569");
    root.style.setProperty("--sidebar-text-hover", "#0f172a");
    root.style.setProperty("--sidebar-hover-bg", "#f1f5f9");
    root.style.setProperty("--sidebar-footer-bg", "#ffffff");
    root.style.setProperty("--sidebar-card-bg", "#f8fafc");
    root.style.setProperty("--sidebar-card-text", "#0f172a");
    root.style.setProperty("--sidebar-card-border", "#e2e8f0");
    root.style.setProperty("--sidebar-active-bg", `rgba(${r}, ${g}, ${b}, 0.12)`);
    root.style.setProperty("--sidebar-active-text", color);
    root.style.setProperty("--sidebar-active-border", color);
    root.style.setProperty("--sidebar-active-icon", color);
  } else if (theme === "Accent Sidebar") {
    root.setAttribute("data-sidebar-theme", "accent");
    root.style.setProperty("--sidebar-bg", `linear-gradient(180deg, ${color} 0%, #030712 100%)`);
    root.style.setProperty("--sidebar-border", "rgba(255, 255, 255, 0.15)");
    root.style.setProperty("--sidebar-brand-bg", "rgba(0, 0, 0, 0.25)");
    root.style.setProperty("--sidebar-brand-text", "#ffffff");
    root.style.setProperty("--sidebar-nav-label", "rgba(255, 255, 255, 0.7)");
    root.style.setProperty("--sidebar-text", "rgba(255, 255, 255, 0.88)");
    root.style.setProperty("--sidebar-text-hover", "#ffffff");
    root.style.setProperty("--sidebar-hover-bg", "rgba(255, 255, 255, 0.12)");
    root.style.setProperty("--sidebar-footer-bg", "rgba(0, 0, 0, 0.3)");
    root.style.setProperty("--sidebar-card-bg", "rgba(255, 255, 255, 0.1)");
    root.style.setProperty("--sidebar-card-text", "#ffffff");
    root.style.setProperty("--sidebar-card-border", "rgba(255, 255, 255, 0.2)");
    root.style.setProperty("--sidebar-active-bg", "rgba(255, 255, 255, 0.25)");
    root.style.setProperty("--sidebar-active-text", "#ffffff");
    root.style.setProperty("--sidebar-active-border", "#ffffff");
    root.style.setProperty("--sidebar-active-icon", "#ffffff");
  } else {
    // Dark Sidebar
    root.setAttribute("data-sidebar-theme", "dark");
    root.style.setProperty("--sidebar-bg", "#020617");
    root.style.setProperty("--sidebar-border", "#1e293b");
    root.style.setProperty("--sidebar-brand-bg", "#020617");
    root.style.setProperty("--sidebar-brand-text", "#f8fafc");
    root.style.setProperty("--sidebar-nav-label", "#64748b");
    root.style.setProperty("--sidebar-text", "#94a3b8");
    root.style.setProperty("--sidebar-text-hover", "#f8fafc");
    root.style.setProperty("--sidebar-hover-bg", "#0f172a");
    root.style.setProperty("--sidebar-footer-bg", "#020617");
    root.style.setProperty("--sidebar-card-bg", "#0f172a");
    root.style.setProperty("--sidebar-card-text", "#f8fafc");
    root.style.setProperty("--sidebar-card-border", "#1e293b");
    root.style.setProperty("--sidebar-active-bg", `rgba(${r}, ${g}, ${b}, 0.18)`);
    root.style.setProperty("--sidebar-active-text", "#ffffff");
    root.style.setProperty("--sidebar-active-border", color);
    root.style.setProperty("--sidebar-active-icon", color);
  }
}

export function applyNavbarTheme(navBg?: string, navBorder?: string, navText?: string) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;

  if (navBg) {
    root.style.setProperty("--topbar-bg", navBg);
  } else {
    root.style.removeProperty("--topbar-bg");
  }

  if (navBorder) {
    root.style.setProperty("--topbar-border", navBorder);
  } else {
    root.style.removeProperty("--topbar-border");
  }

  if (navText) {
    root.style.setProperty("--topbar-text", navText);
  } else {
    root.style.removeProperty("--topbar-text");
  }
}

export function applyCardsTheme(cardBg?: string, cardBorder?: string, cardForeground?: string) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;

  if (cardBg) {
    root.style.setProperty("--card", cardBg);
    root.style.setProperty("--color-card", cardBg);
  } else {
    root.style.removeProperty("--card");
    root.style.removeProperty("--color-card");
  }

  if (cardBorder) {
    root.style.setProperty("--border", cardBorder);
    root.style.setProperty("--color-border", cardBorder);
  } else {
    root.style.removeProperty("--border");
    root.style.removeProperty("--color-border");
  }

  if (cardForeground) {
    root.style.setProperty("--card-foreground", cardForeground);
    root.style.setProperty("--color-card-foreground", cardForeground);
  } else {
    root.style.removeProperty("--card-foreground");
    root.style.removeProperty("--color-card-foreground");
  }
}

export function applyGraphTheme(primaryColor: string, secondaryColor?: string) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;

  root.style.setProperty("--chart-1", primaryColor);
  root.style.setProperty("--color-chart-1", primaryColor);

  const sec = secondaryColor || "#a855f7";
  root.style.setProperty("--chart-2", sec);
  root.style.setProperty("--color-chart-2", sec);
}

export function applyDashboardRadius(radius: string) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--radius", radius);
}

export function applyDashboardTheme(color: string) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--primary", color);
  root.style.setProperty("--color-primary", color);
  root.style.setProperty("--ring", color);
  root.style.setProperty("--chart-1", color);
  root.style.setProperty("--color-chart-1", color);
  root.style.setProperty("--accent-foreground", color);
  root.style.setProperty(
    "--primary-gradient",
    `linear-gradient(135deg, ${color} 0%, #a855f7 100%)`,
  );
}

export function applyLandmarkBg(enabled: boolean) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  if (!enabled) {
    root.classList.add("hide-landmark-bg");
  } else {
    root.classList.remove("hide-landmark-bg");
  }
}

/**
 * Update the browser tab favicon dynamically to the custom logo URL or fallback to default
 */
export function applyFavicon(logoUrl?: string) {
  if (typeof window === "undefined") return;
  const href = resolveBrandAssetUrl(logoUrl, "/favicon.ico") || "/favicon.ico";
  const type =
    href.startsWith("data:image/svg") || href.endsWith(".svg")
      ? "image/svg+xml"
      : href.endsWith(".ico")
        ? "image/x-icon"
        : "image/png";

  const iconLinks = document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']");
  if (iconLinks.length === 0) {
    const newLink = document.createElement("link");
    newLink.rel = "icon";
    newLink.href = href;
    newLink.type = type;
    document.head.appendChild(newLink);
  } else {
    iconLinks.forEach((link) => {
      link.href = href;
      link.type = type;
    });
  }
}

/**
 * Apply full cohesive theme bundle
 */
export function applyFullTheme(theme: Partial<ThemeConfig>) {
  if (theme.sidebarTheme !== undefined && theme.sidebarColor !== undefined) {
    applySidebarTheme(theme.sidebarTheme, theme.sidebarColor);
  }
  if (theme.navbarBg !== undefined) {
    applyNavbarTheme(theme.navbarBg, theme.navbarBorder, theme.navbarText);
  }
  if (theme.cardBg !== undefined) {
    applyCardsTheme(theme.cardBg, theme.cardBorder, theme.cardForeground);
  }
  if (theme.graphPrimary !== undefined) {
    applyGraphTheme(theme.graphPrimary, theme.graphSecondary);
  }
  if (theme.dashboardColor !== undefined) {
    applyDashboardTheme(theme.dashboardColor);
  }
  if (theme.radius !== undefined) {
    applyDashboardRadius(theme.radius);
  }
  if (theme.landmarkBg !== undefined) {
    applyLandmarkBg(theme.landmarkBg);
  }
}

/**
 * Load all saved themes from localStorage and initialize on documentElement
 */
export function loadSavedTheme() {
  if (typeof window === "undefined") return;

  try {
    const root = document.documentElement;
    const savedThemeMode = localStorage.getItem("website-theme-mode");
    const savedDark = localStorage.getItem("metor-dark-mode");

    let isDark = false;
    if (savedDark === "true" || savedThemeMode === "Dark") {
      isDark = true;
      root.classList.add("dark");
    } else if (savedDark === "false" || savedThemeMode === "Light") {
      isDark = false;
      root.classList.remove("dark");
    } else if (savedThemeMode === "System") {
      isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (isDark) root.classList.add("dark");
      else root.classList.remove("dark");
    } else {
      isDark = root.classList.contains("dark");
    }

    const sidebarTheme =
      localStorage.getItem("website-sidebar-theme") ?? (isDark ? "Dark Sidebar" : "Light Sidebar");
    const sidebarColor = localStorage.getItem("website-sidebar-color") || "#2563eb";
    applySidebarTheme(sidebarTheme, sidebarColor);

    const navbarBg = localStorage.getItem("website-navbar-bg") || "";
    const navbarBorder = localStorage.getItem("website-navbar-border") || "";
    const navbarText = localStorage.getItem("website-navbar-text") || "";
    if (navbarBg) applyNavbarTheme(navbarBg, navbarBorder, navbarText);

    const cardBg = localStorage.getItem("website-card-bg") || "";
    const cardBorder = localStorage.getItem("website-card-border") || "";
    const cardFg = localStorage.getItem("website-card-fg") || "";
    if (cardBg) applyCardsTheme(cardBg, cardBorder, cardFg);

    const graphPrimary = localStorage.getItem("website-graph-primary") || "#6366f1";
    const graphSecondary = localStorage.getItem("website-graph-secondary") || "#a855f7";
    applyGraphTheme(graphPrimary, graphSecondary);

    const dashboardColor = localStorage.getItem("website-color-theme") || "#2563eb";
    applyDashboardTheme(dashboardColor);

    const radius = localStorage.getItem("website-corner-radius") || "0.625rem";
    applyDashboardRadius(radius);

    const landmarkBg = localStorage.getItem("website-landmark-bg") !== "false";
    applyLandmarkBg(landmarkBg);
  } catch {
    // ignore
  }
}
