import React, { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Settings as SettingsIcon,
  Palette,
  Sparkles,
  LayoutDashboard,
  SlidersHorizontal,
  Sun,
  Moon,
  Laptop,
  Image as ImageIcon,
  Check,
  RotateCcw,
  Sliders,
  Maximize2,
  TrendingUp,
  Activity,
  Layers,
  BarChart3,
  Globe,
  Wand2,
  CheckCircle2,
  RefreshCw,
  Eye,
  Info,
  Square,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  sidebarColorsRow1,
  sidebarColorsRow2,
  dashboardColors,
  navbarColorPresets,
  cardColorPresets,
  graphColorPresets,
  radiusPresets,
  aiColorSchemes,
  generateHarmoniousAiTheme,
  applySidebarTheme,
  applyNavbarTheme,
  applyCardsTheme,
  applyGraphTheme,
  applyDashboardRadius,
  applyDashboardTheme,
  applyLandmarkBg,
  AiScheme,
} from "@/lib/metor/theme";
import "./SettingsPage.css";

export function SettingsPage() {
  // Theme Mode (System, Light, Dark)
  const [themeMode, setThemeMode] = useState<"System" | "Light" | "Dark">("Dark");
  const [darkMode, setDarkMode] = useState(true);

  // 1. Sidebar Color & Mode
  const [sidebarTheme, setSidebarTheme] = useState("Dark Sidebar");
  const [sidebarColor, setSidebarColor] = useState("#2563eb");

  // 2. Navbar / Topbar Color
  const [navbarBg, setNavbarBg] = useState("#090d16");
  const [navbarBorder, setNavbarBorder] = useState("#1e293b");
  const [navbarText, setNavbarText] = useState("#f8fafc");

  // 3. Cards Surface & Border
  const [cardBg, setCardBg] = useState("#111827");
  const [cardBorder, setCardBorder] = useState("#1e293b");
  const [cardFg, setCardFg] = useState("#f8fafc");

  // 4. Graph & Analytics Colors
  const [graphPrimary, setGraphPrimary] = useState("#6366f1");
  const [graphSecondary, setGraphSecondary] = useState("#a855f7");

  // 5. Dashboard Primary Accent Color
  const [dashboardColor, setDashboardColor] = useState("#6366f1");

  // 6. Page Layout & Component Settings
  const [cornerRadius, setCornerRadius] = useState("0.625rem");
  const [componentDensity, setComponentDensity] = useState<"compact" | "comfortable" | "spacious">(
    "comfortable",
  );
  const [landmarkBg, setLandmarkBg] = useState(true);
  const [pageTransitions, setPageTransitions] = useState(true);

  // 7. AI Auto-Managed Theme Option
  const [autoManaged, setAutoManaged] = useState(false);
  const [selectedAiSchemeId, setSelectedAiSchemeId] = useState<string>("cyber-indigo");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Hydrate initial values from localStorage
  useEffect(() => {
    try {
      const savedThemeMode = localStorage.getItem("website-theme-mode");
      const savedDark = localStorage.getItem("metor-dark-mode");

      let isDark = false;
      if (savedDark === "true" || savedThemeMode === "Dark") {
        isDark = true;
      } else if (savedDark === "false" || savedThemeMode === "Light") {
        isDark = false;
      } else if (savedThemeMode === "System") {
        isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      } else {
        isDark = document.documentElement.classList.contains("dark");
      }

      setDarkMode(isDark);
      if (isDark) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }

      const activeThemeMode = (savedThemeMode as any) || (isDark ? "Dark" : "Light");
      setThemeMode(activeThemeMode);

      const savedSbTheme = localStorage.getItem("website-sidebar-theme");
      if (savedSbTheme !== null) {
        setSidebarTheme(savedSbTheme);
      } else {
        setSidebarTheme(isDark ? "Dark Sidebar" : "Light Sidebar");
      }

      const savedSbColor = localStorage.getItem("website-sidebar-color");
      if (savedSbColor) setSidebarColor(savedSbColor);

      const savedNavBg = localStorage.getItem("website-navbar-bg");
      if (savedNavBg) setNavbarBg(savedNavBg);

      const savedNavBorder = localStorage.getItem("website-navbar-border");
      if (savedNavBorder) setNavbarBorder(savedNavBorder);

      const savedNavText = localStorage.getItem("website-navbar-text");
      if (savedNavText) setNavbarText(savedNavText);

      const savedCardBg = localStorage.getItem("website-card-bg");
      if (savedCardBg) setCardBg(savedCardBg);

      const savedCardBorder = localStorage.getItem("website-card-border");
      if (savedCardBorder) setCardBorder(savedCardBorder);

      const savedCardFg = localStorage.getItem("website-card-fg");
      if (savedCardFg) setCardFg(savedCardFg);

      const savedGraphPrimary = localStorage.getItem("website-graph-primary");
      if (savedGraphPrimary) setGraphPrimary(savedGraphPrimary);

      const savedGraphSecondary = localStorage.getItem("website-graph-secondary");
      if (savedGraphSecondary) setGraphSecondary(savedGraphSecondary);

      const savedDashColor = localStorage.getItem("website-color-theme");
      if (savedDashColor) setDashboardColor(savedDashColor);

      const savedRadius = localStorage.getItem("website-corner-radius");
      if (savedRadius) setCornerRadius(savedRadius);

      const savedDensity = localStorage.getItem("website-component-density") as any;
      if (savedDensity) setComponentDensity(savedDensity);

      const savedLandmark = localStorage.getItem("website-landmark-bg");
      if (savedLandmark !== null) setLandmarkBg(savedLandmark !== "false");

      const savedTransitions = localStorage.getItem("website-page-transitions");
      if (savedTransitions !== null) setPageTransitions(savedTransitions !== "false");

      const savedAuto = localStorage.getItem("website-auto-managed-theme");
      if (savedAuto !== null) setAutoManaged(savedAuto === "true");

      const savedAiScheme = localStorage.getItem("website-ai-scheme-id");
      if (savedAiScheme) setSelectedAiSchemeId(savedAiScheme);
    } catch {
      // ignore
    }
  }, []);

  // Dispatch and apply sidebar changes
  const handleSidebarColorChange = (color: string) => {
    setSidebarColor(color);
    applySidebarTheme(sidebarTheme, color);
    window.dispatchEvent(
      new CustomEvent("website-sidebar-theme-change", { detail: { theme: sidebarTheme, color } }),
    );

    if (autoManaged) {
      handleAutoCoordinateFromColor(color);
    }
  };

  const handleSidebarThemeChange = (newTheme: string) => {
    setSidebarTheme(newTheme);
    applySidebarTheme(newTheme, sidebarColor);
    window.dispatchEvent(
      new CustomEvent("website-sidebar-theme-change", {
        detail: { theme: newTheme, color: sidebarColor },
      }),
    );
    toast.success(`Sidebar style mode set to ${newTheme || "Default"}`);
  };

  // Dispatch and apply navbar changes
  const handleNavbarChange = (bg: string, border: string, text: string) => {
    setNavbarBg(bg);
    setNavbarBorder(border);
    setNavbarText(text);
    applyNavbarTheme(bg, border, text);
    window.dispatchEvent(
      new CustomEvent("website-navbar-theme-change", { detail: { bg, border, text } }),
    );
  };

  // Dispatch and apply card changes
  const handleCardsChange = (bg: string, border: string, fg: string) => {
    setCardBg(bg);
    setCardBorder(border);
    setCardFg(fg);
    applyCardsTheme(bg, border, fg);
    window.dispatchEvent(
      new CustomEvent("website-cards-theme-change", { detail: { bg, border, fg } }),
    );
  };

  // Dispatch and apply graph changes
  const handleGraphChange = (primary: string, secondary?: string) => {
    const sec = secondary || graphSecondary;
    setGraphPrimary(primary);
    setGraphSecondary(sec);
    applyGraphTheme(primary, sec);
    window.dispatchEvent(
      new CustomEvent("website-graph-theme-change", { detail: { primary, secondary: sec } }),
    );
  };

  // Dispatch and apply dashboard primary accent
  const handleDashboardColorSelect = (color: string) => {
    setDashboardColor(color);
    applyDashboardTheme(color);
    window.dispatchEvent(new CustomEvent("website-color-theme-change", { detail: { color } }));

    if (autoManaged) {
      handleAutoCoordinateFromColor(color);
    }
  };

  // Dispatch and apply corner radius
  const handleRadiusChange = (radiusVal: string) => {
    setCornerRadius(radiusVal);
    applyDashboardRadius(radiusVal);
    window.dispatchEvent(
      new CustomEvent("website-radius-change", { detail: { radius: radiusVal } }),
    );
    toast.success(`Dashboard corner radius set to ${radiusVal}`);
  };

  // Toggle Theme Mode (Light / Dark)
  const handleToggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    setThemeMode(nextDark ? "Dark" : "Light");
    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("metor-dark-mode", "true");
      localStorage.setItem("website-theme-mode", "Dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("metor-dark-mode", "false");
      localStorage.setItem("website-theme-mode", "Light");
    }
    window.dispatchEvent(
      new CustomEvent("website-darkmode-change", { detail: { darkMode: nextDark } }),
    );
    toast.success(`Switched to ${nextDark ? "Dark Mode" : "Light Mode"}`);
  };

  const handleThemeModeSelect = (mode: "System" | "Light" | "Dark") => {
    setThemeMode(mode);
    localStorage.setItem("website-theme-mode", mode);
    if (mode === "Dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
      localStorage.setItem("metor-dark-mode", "true");
      window.dispatchEvent(
        new CustomEvent("website-darkmode-change", { detail: { darkMode: true } }),
      );
    } else if (mode === "Light") {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
      localStorage.setItem("metor-dark-mode", "false");
      window.dispatchEvent(
        new CustomEvent("website-darkmode-change", { detail: { darkMode: false } }),
      );
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      setDarkMode(prefersDark);
      if (prefersDark) document.documentElement.classList.add("dark");
      else document.documentElement.classList.remove("dark");
      localStorage.setItem("metor-dark-mode", prefersDark ? "true" : "false");
      window.dispatchEvent(
        new CustomEvent("website-darkmode-change", { detail: { darkMode: prefersDark } }),
      );
    }
    toast.success(`Theme mode set to ${mode}`);
  };

  // Landmark background blur toggle
  const handleToggleLandmarkBg = () => {
    const next = !landmarkBg;
    setLandmarkBg(next);
    applyLandmarkBg(next);
    window.dispatchEvent(
      new CustomEvent("website-landmark-bg-change", { detail: { enabled: next } }),
    );
    toast.success(`Landmark background ${next ? "enabled" : "hidden"}`);
  };

  // Auto-Managed Color Coordination Algorithm
  const handleAutoCoordinateFromColor = (primarySeed: string) => {
    const generated = generateHarmoniousAiTheme(primarySeed);
    setNavbarBg(generated.navbarBg);
    setNavbarBorder(generated.navbarBorder);
    setNavbarText(generated.navbarText);
    setCardBg(generated.cardBg);
    setCardBorder(generated.cardBorder);
    setCardFg(generated.cardForeground);
    setGraphPrimary(generated.graphPrimary);
    setGraphSecondary(generated.graphSecondary);
    setSidebarColor(generated.sidebarColor);
    setDashboardColor(generated.dashboardColor);

    applyNavbarTheme(generated.navbarBg, generated.navbarBorder, generated.navbarText);
    applyCardsTheme(generated.cardBg, generated.cardBorder, generated.cardForeground);
    applyGraphTheme(generated.graphPrimary, generated.graphSecondary);
    applySidebarTheme(sidebarTheme, generated.sidebarColor);
    applyDashboardTheme(generated.dashboardColor);

    window.dispatchEvent(
      new CustomEvent("website-navbar-theme-change", {
        detail: {
          bg: generated.navbarBg,
          border: generated.navbarBorder,
          text: generated.navbarText,
        },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-cards-theme-change", {
        detail: {
          bg: generated.cardBg,
          border: generated.cardBorder,
          fg: generated.cardForeground,
        },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-graph-theme-change", {
        detail: { primary: generated.graphPrimary, secondary: generated.graphSecondary },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-sidebar-theme-change", {
        detail: { theme: sidebarTheme, color: generated.sidebarColor },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-color-theme-change", {
        detail: { color: generated.dashboardColor },
      }),
    );
  };

  // Apply Curated AI Palette
  const handleApplyAiScheme = (scheme: AiScheme) => {
    setSelectedAiSchemeId(scheme.id);
    setSidebarTheme(scheme.sidebarTheme);
    setSidebarColor(scheme.sidebarColor);
    setNavbarBg(scheme.navbarBg);
    setNavbarBorder(scheme.navbarBorder);
    setNavbarText(scheme.navbarText);
    setCardBg(scheme.cardBg);
    setCardBorder(scheme.cardBorder);
    setCardFg(scheme.cardForeground);
    setGraphPrimary(scheme.graphPrimary);
    setGraphSecondary(scheme.graphSecondary);
    setDashboardColor(scheme.dashboardColor);

    applySidebarTheme(scheme.sidebarTheme, scheme.sidebarColor);
    applyNavbarTheme(scheme.navbarBg, scheme.navbarBorder, scheme.navbarText);
    applyCardsTheme(scheme.cardBg, scheme.cardBorder, scheme.cardForeground);
    applyGraphTheme(scheme.graphPrimary, scheme.graphSecondary);
    applyDashboardTheme(scheme.dashboardColor);

    window.dispatchEvent(
      new CustomEvent("website-sidebar-theme-change", {
        detail: { theme: scheme.sidebarTheme, color: scheme.sidebarColor },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-navbar-theme-change", {
        detail: { bg: scheme.navbarBg, border: scheme.navbarBorder, text: scheme.navbarText },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-cards-theme-change", {
        detail: { bg: scheme.cardBg, border: scheme.cardBorder, fg: scheme.cardForeground },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-graph-theme-change", {
        detail: { primary: scheme.graphPrimary, secondary: scheme.graphSecondary },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-color-theme-change", { detail: { color: scheme.dashboardColor } }),
    );

    toast.success(`✨ Applied AI Color Scheme: ${scheme.name}`);
  };

  // Click ✨ Generate AI Harmonious Scheme
  const handleGenerateHarmoniousAi = () => {
    setIsGeneratingAi(true);
    setTimeout(() => {
      const generated = generateHarmoniousAiTheme();
      setSelectedAiSchemeId(generated.id);
      setSidebarTheme(generated.sidebarTheme);
      setSidebarColor(generated.sidebarColor);
      setNavbarBg(generated.navbarBg);
      setNavbarBorder(generated.navbarBorder);
      setNavbarText(generated.navbarText);
      setCardBg(generated.cardBg);
      setCardBorder(generated.cardBorder);
      setCardFg(generated.cardForeground);
      setGraphPrimary(generated.graphPrimary);
      setGraphSecondary(generated.graphSecondary);
      setDashboardColor(generated.dashboardColor);

      applySidebarTheme(generated.sidebarTheme, generated.sidebarColor);
      applyNavbarTheme(generated.navbarBg, generated.navbarBorder, generated.navbarText);
      applyCardsTheme(generated.cardBg, generated.cardBorder, generated.cardForeground);
      applyGraphTheme(generated.graphPrimary, generated.graphSecondary);
      applyDashboardTheme(generated.dashboardColor);

      window.dispatchEvent(
        new CustomEvent("website-sidebar-theme-change", {
          detail: { theme: generated.sidebarTheme, color: generated.sidebarColor },
        }),
      );
      window.dispatchEvent(
        new CustomEvent("website-navbar-theme-change", {
          detail: {
            bg: generated.navbarBg,
            border: generated.navbarBorder,
            text: generated.navbarText,
          },
        }),
      );
      window.dispatchEvent(
        new CustomEvent("website-cards-theme-change", {
          detail: {
            bg: generated.cardBg,
            border: generated.cardBorder,
            fg: generated.cardForeground,
          },
        }),
      );
      window.dispatchEvent(
        new CustomEvent("website-graph-theme-change", {
          detail: { primary: generated.graphPrimary, secondary: generated.graphSecondary },
        }),
      );
      window.dispatchEvent(
        new CustomEvent("website-color-theme-change", {
          detail: { color: generated.dashboardColor },
        }),
      );

      setIsGeneratingAi(false);
      toast.success("✨ Fresh AI Harmonious color scheme generated and applied!");
    }, 280);
  };

  // Save All Changes Permanently to LocalStorage
  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();

    localStorage.setItem("website-sidebar-theme", sidebarTheme);
    localStorage.setItem("website-sidebar-color", sidebarColor);
    localStorage.setItem("website-navbar-bg", navbarBg);
    localStorage.setItem("website-navbar-border", navbarBorder);
    localStorage.setItem("website-navbar-text", navbarText);
    localStorage.setItem("website-card-bg", cardBg);
    localStorage.setItem("website-card-border", cardBorder);
    localStorage.setItem("website-card-fg", cardFg);
    localStorage.setItem("website-graph-primary", graphPrimary);
    localStorage.setItem("website-graph-secondary", graphSecondary);
    localStorage.setItem("website-color-theme", dashboardColor);
    localStorage.setItem("website-corner-radius", cornerRadius);
    localStorage.setItem("website-component-density", componentDensity);
    localStorage.setItem("website-landmark-bg", String(landmarkBg));
    localStorage.setItem("website-page-transitions", String(pageTransitions));
    localStorage.setItem("website-auto-managed-theme", String(autoManaged));
    localStorage.setItem("website-ai-scheme-id", selectedAiSchemeId);
    localStorage.setItem("website-theme-mode", themeMode);
    localStorage.setItem("metor-dark-mode", darkMode ? "true" : "false");

    applySidebarTheme(sidebarTheme, sidebarColor);
    applyNavbarTheme(navbarBg, navbarBorder, navbarText);
    applyCardsTheme(cardBg, cardBorder, cardFg);
    applyGraphTheme(graphPrimary, graphSecondary);
    applyDashboardTheme(dashboardColor);
    applyDashboardRadius(cornerRadius);
    applyLandmarkBg(landmarkBg);

    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    window.dispatchEvent(
      new CustomEvent("website-sidebar-theme-change", {
        detail: { theme: sidebarTheme, color: sidebarColor },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-navbar-theme-change", {
        detail: { bg: navbarBg, border: navbarBorder, text: navbarText },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-cards-theme-change", {
        detail: { bg: cardBg, border: cardBorder, fg: cardFg },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-graph-theme-change", {
        detail: { primary: graphPrimary, secondary: graphSecondary },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-color-theme-change", { detail: { color: dashboardColor } }),
    );
    window.dispatchEvent(
      new CustomEvent("website-radius-change", { detail: { radius: cornerRadius } }),
    );
    window.dispatchEvent(
      new CustomEvent("website-landmark-bg-change", { detail: { enabled: landmarkBg } }),
    );
    window.dispatchEvent(new CustomEvent("website-darkmode-change", { detail: { darkMode } }));

    toast.success("All color schemes, layout settings, and preferences saved permanently!");
  };

  // Reset to Defaults (Clean Standard Light Mode)
  const handleResetDefaults = () => {
    setSidebarTheme("Light Sidebar");
    setSidebarColor("#2563eb");
    setNavbarBg("");
    setNavbarBorder("");
    setNavbarText("");
    setCardBg("");
    setCardBorder("");
    setCardFg("");
    setGraphPrimary("#6366f1");
    setGraphSecondary("#a855f7");
    setDashboardColor("#2563eb");
    setCornerRadius("0.625rem");
    setComponentDensity("comfortable");
    setLandmarkBg(true);
    setPageTransitions(true);
    setAutoManaged(false);
    setSelectedAiSchemeId("cyber-indigo");
    setThemeMode("Light");
    setDarkMode(false);

    document.documentElement.classList.remove("dark");

    localStorage.setItem("website-sidebar-theme", "Light Sidebar");
    localStorage.setItem("website-sidebar-color", "#2563eb");
    localStorage.removeItem("website-navbar-bg");
    localStorage.removeItem("website-navbar-border");
    localStorage.removeItem("website-navbar-text");
    localStorage.removeItem("website-card-bg");
    localStorage.removeItem("website-card-border");
    localStorage.removeItem("website-card-fg");
    localStorage.setItem("website-graph-primary", "#6366f1");
    localStorage.setItem("website-graph-secondary", "#a855f7");
    localStorage.setItem("website-color-theme", "#2563eb");
    localStorage.setItem("website-corner-radius", "0.625rem");
    localStorage.setItem("website-component-density", "comfortable");
    localStorage.setItem("website-landmark-bg", "true");
    localStorage.setItem("website-page-transitions", "true");
    localStorage.setItem("website-auto-managed-theme", "false");
    localStorage.setItem("website-ai-scheme-id", "cyber-indigo");
    localStorage.setItem("website-theme-mode", "Light");
    localStorage.setItem("metor-dark-mode", "false");

    applySidebarTheme("Light Sidebar", "#2563eb");
    applyNavbarTheme("", "", "");
    applyCardsTheme("", "", "");
    applyGraphTheme("#6366f1", "#a855f7");
    applyDashboardTheme("#2563eb");
    applyDashboardRadius("0.625rem");
    applyLandmarkBg(true);

    window.dispatchEvent(
      new CustomEvent("website-sidebar-theme-change", {
        detail: { theme: "Light Sidebar", color: "#2563eb" },
      }),
    );
    window.dispatchEvent(new CustomEvent("website-navbar-theme-change", { detail: {} }));
    window.dispatchEvent(new CustomEvent("website-cards-theme-change", { detail: {} }));
    window.dispatchEvent(
      new CustomEvent("website-graph-theme-change", {
        detail: { primary: "#6366f1", secondary: "#a855f7" },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("website-color-theme-change", { detail: { color: "#2563eb" } }),
    );
    window.dispatchEvent(
      new CustomEvent("website-radius-change", { detail: { radius: "0.625rem" } }),
    );
    window.dispatchEvent(
      new CustomEvent("website-landmark-bg-change", { detail: { enabled: true } }),
    );
    window.dispatchEvent(
      new CustomEvent("website-darkmode-change", { detail: { darkMode: false } }),
    );

    toast.info("Theme and dashboard page settings reset to default values (Light Mode)");
  };

  return (
    <div className="theme-settings-container">
      {/* 1. HEADER BANNER NAMED STRICTLY "setting" */}
      <div className="theme-settings-header-banner">
        <div className="header-icon-wrapper">
          <SettingsIcon size={28} className="text-blue-500 animate-spin-slow" />
        </div>
        <div className="header-text-block">
          <div className="flex items-center gap-2">
            <h1>setting</h1>
            <span className="badge-pill-accent">Theme & AI Studio</span>
          </div>
          <p>
            Configure dashboard colors (sidebar, navbar, cards, graph), AI color scheme generator,
            live preview, and page component layout
          </p>
        </div>
        <div className="header-actions-block">
          <Button
            asChild
            variant="outline"
            className="gap-2 border-slate-700/80 hover:bg-slate-800"
          >
            <Link to="/global-settings">
              <Globe size={15} className="text-blue-400" />
              <span>Go to Brand setting</span>
              <ArrowRight size={14} className="text-muted-foreground" />
            </Link>
          </Button>
        </div>
      </div>

      <form onSubmit={handleSaveAll} className="theme-settings-form">
        {/* ==================== 2. AI COLOR SCHEME & LIVE PREVIEW SHOWCASE ==================== */}
        <section className="theme-card ai-showcase-card">
          <div className="theme-card-head ai-gradient-head">
            <div className="flex items-center gap-3">
              <span className="card-head-icon purple">
                <Sparkles size={18} />
              </span>
              <div>
                <h2>AI Color Scheme & Live Preview Card</h2>
                <p className="card-head-subtitle">
                  Real-time interactive dashboard simulator with AI color harmony intelligence
                </p>
              </div>
            </div>

            <div className="ai-head-actions">
              {/* Auto-Managed Option Switch */}
              <label
                className="auto-manage-toggle-label"
                title="Enable AI to dynamically harmonize all color schemes"
              >
                <span className="auto-manage-text">
                  <strong>AI Auto-Managed Palette</strong>
                  <span
                    className="auto-manage-status-dot"
                    style={{ backgroundColor: autoManaged ? "#10b981" : "#64748b" }}
                  />
                </span>
                <input
                  type="checkbox"
                  checked={autoManaged}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoManaged(checked);
                    if (checked) {
                      handleAutoCoordinateFromColor(dashboardColor);
                      toast.success(
                        "Website auto-managed color scheme enabled! Colors harmonized.",
                      );
                    } else {
                      toast.info("Auto-managed scheme disabled. Manual control active.");
                    }
                  }}
                  className="theme-switch-checkbox"
                />
                <span className="theme-switch-slider" />
              </label>

              {/* Generate AI Button */}
              <Button
                type="button"
                onClick={handleGenerateHarmoniousAi}
                disabled={isGeneratingAi}
                className="ai-generate-button"
              >
                <Wand2 size={16} className={isGeneratingAi ? "animate-spin" : ""} />
                <span>
                  {isGeneratingAi ? "Harmonizing..." : "✨ Generate AI Harmonious Scheme"}
                </span>
              </Button>
            </div>
          </div>

          <div className="theme-card-body ai-showcase-grid">
            {/* LEFT: LIVE PREVIEW CARD (MINIATURE DASHBOARD) */}
            <div className="live-preview-panel">
              <div className="live-preview-panel-header">
                <div className="flex items-center gap-2">
                  <Eye size={15} className="text-blue-400" />
                  <strong>Live Preview Card (Dashboard Simulator)</strong>
                </div>
                <span className="live-indicator-pill">
                  <span className="pulse-dot" /> Live Reactive
                </span>
              </div>

              {/* Mini Interactive Dashboard Mockup */}
              <div
                className="mini-dashboard-mockup"
                style={{
                  borderRadius: cornerRadius,
                  borderColor: cardBorder,
                }}
              >
                {/* Mini Left Sidebar */}
                <div
                  className="mini-sidebar"
                  style={{
                    background:
                      sidebarTheme === "Light Sidebar"
                        ? "#ffffff"
                        : sidebarTheme === "Accent Sidebar"
                          ? `linear-gradient(180deg, ${sidebarColor} 0%, #030712 100%)`
                          : "#020617",
                    borderRight: `1px solid ${sidebarTheme === "Light Sidebar" ? "#e2e8f0" : "rgba(255, 255, 255, 0.08)"}`,
                  }}
                >
                  <div className="mini-sb-brand">
                    <span className="mini-logo-dot" style={{ backgroundColor: sidebarColor }} />
                    <span
                      className="mini-brand-text"
                      style={{ color: sidebarTheme === "Light Sidebar" ? "#0f172a" : "#ffffff" }}
                    >
                      Admin
                    </span>
                  </div>

                  <div className="mini-sb-nav">
                    <div
                      className="mini-nav-item active"
                      style={{
                        backgroundColor:
                          sidebarTheme === "Light Sidebar"
                            ? `${sidebarColor}22`
                            : `${sidebarColor}33`,
                        borderLeft: `3px solid ${sidebarColor}`,
                        color: sidebarTheme === "Light Sidebar" ? sidebarColor : "#ffffff",
                      }}
                    >
                      <LayoutDashboard size={11} />
                      <span>Dashboard</span>
                    </div>
                    <div
                      className="mini-nav-item"
                      style={{ color: sidebarTheme === "Light Sidebar" ? "#475569" : "#94a3b8" }}
                    >
                      <Activity size={11} />
                      <span>Analytics</span>
                    </div>
                    <div
                      className="mini-nav-item"
                      style={{ color: sidebarTheme === "Light Sidebar" ? "#475569" : "#94a3b8" }}
                    >
                      <Layers size={11} />
                      <span>Orders</span>
                    </div>
                    <div
                      className="mini-nav-item"
                      style={{ color: sidebarTheme === "Light Sidebar" ? "#475569" : "#94a3b8" }}
                    >
                      <SettingsIcon size={11} />
                      <span>setting</span>
                    </div>
                  </div>
                </div>

                {/* Mini Main Content Area */}
                <div className="mini-main-content">
                  {/* Mini Navbar / Topbar */}
                  <div
                    className="mini-topbar"
                    style={{
                      backgroundColor: navbarBg,
                      borderBottom: `1px solid ${navbarBorder}`,
                      color: navbarText,
                    }}
                  >
                    <div className="mini-breadcrumb">
                      <span>Overview</span>
                      <span className="mx-1 opacity-50">&gt;</span>
                      <strong>Dashboard</strong>
                    </div>

                    <div className="mini-topbar-tools">
                      <div className="mini-search-box" style={{ borderColor: navbarBorder }}>
                        <span>Search...</span>
                      </div>
                      <div className="mini-icon-circle" style={{ borderColor: navbarBorder }}>
                        <span
                          className="mini-badge-dot"
                          style={{ backgroundColor: graphPrimary }}
                        />
                      </div>
                      <div
                        className="mini-user-avatar"
                        style={{ backgroundColor: sidebarColor, color: "#ffffff" }}
                      >
                        A
                      </div>
                    </div>
                  </div>

                  {/* Mini Dashboard Body */}
                  <div className="mini-body-viewport">
                    {/* 2 Stat Cards */}
                    <div className="mini-cards-row">
                      <div
                        className="mini-stat-card"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: cardBorder,
                          color: cardFg,
                          borderRadius: `calc(${cornerRadius} - 2px)`,
                        }}
                      >
                        <div className="mini-card-label">Revenue Today</div>
                        <div className="mini-card-metric" style={{ color: cardFg }}>
                          $24,850
                        </div>
                        <div className="mini-card-badge" style={{ color: graphPrimary }}>
                          <TrendingUp size={10} className="inline mr-1" />
                          +18.4%
                        </div>
                      </div>

                      <div
                        className="mini-stat-card"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: cardBorder,
                          color: cardFg,
                          borderRadius: `calc(${cornerRadius} - 2px)`,
                        }}
                      >
                        <div className="mini-card-label">Active Orders</div>
                        <div className="mini-card-metric" style={{ color: cardFg }}>
                          142 Orders
                        </div>
                        <div className="mini-card-badge" style={{ color: graphSecondary }}>
                          <Activity size={10} className="inline mr-1" />
                          98.6% On Time
                        </div>
                      </div>
                    </div>

                    {/* Mini SVG Live Graph Component */}
                    <div
                      className="mini-chart-card"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: cardBorder,
                        borderRadius: `calc(${cornerRadius} - 2px)`,
                      }}
                    >
                      <div className="mini-chart-head">
                        <span style={{ color: cardFg, fontSize: "11px", fontWeight: 700 }}>
                          Sales Analytics Curve
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className="mini-legend-dot"
                            style={{ backgroundColor: graphPrimary }}
                          />
                          <small style={{ color: cardFg, fontSize: "9px", opacity: 0.8 }}>
                            Primary
                          </small>
                          <span
                            className="mini-legend-dot"
                            style={{ backgroundColor: graphSecondary }}
                          />
                          <small style={{ color: cardFg, fontSize: "9px", opacity: 0.8 }}>
                            Accent
                          </small>
                        </div>
                      </div>

                      {/* Interactive SVG Chart */}
                      <div className="mini-svg-container">
                        <svg viewBox="0 0 300 90" className="w-full h-20 overflow-visible">
                          <defs>
                            <linearGradient id="liveGraphGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={graphPrimary} stopOpacity="0.55" />
                              <stop offset="100%" stopColor={graphPrimary} stopOpacity="0.0" />
                            </linearGradient>
                            <linearGradient id="liveGraphSecGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={graphSecondary} stopOpacity="0.35" />
                              <stop offset="100%" stopColor={graphSecondary} stopOpacity="0.0" />
                            </linearGradient>
                          </defs>

                          {/* Grid Lines */}
                          <line
                            x1="0"
                            y1="20"
                            x2="300"
                            y2="20"
                            stroke={cardBorder}
                            strokeDasharray="3 3"
                            opacity="0.6"
                          />
                          <line
                            x1="0"
                            y1="50"
                            x2="300"
                            y2="50"
                            stroke={cardBorder}
                            strokeDasharray="3 3"
                            opacity="0.6"
                          />
                          <line x1="0" y1="80" x2="300" y2="80" stroke={cardBorder} opacity="0.8" />

                          {/* Secondary Chart Curve Fill & Stroke */}
                          <path
                            d="M 10 70 Q 60 55, 110 60 T 210 35 T 290 40 L 290 85 L 10 85 Z"
                            fill="url(#liveGraphSecGrad)"
                          />
                          <path
                            d="M 10 70 Q 60 55, 110 60 T 210 35 T 290 40"
                            fill="none"
                            stroke={graphSecondary}
                            strokeWidth="2"
                            strokeDasharray="4 2"
                          />

                          {/* Primary Chart Curve Fill & Stroke */}
                          <path
                            d="M 10 65 Q 70 20, 130 45 T 210 15 T 290 25 L 290 85 L 10 85 Z"
                            fill="url(#liveGraphGrad)"
                          />
                          <path
                            d="M 10 65 Q 70 20, 130 45 T 210 15 T 290 25"
                            fill="none"
                            stroke={graphPrimary}
                            strokeWidth="2.5"
                          />

                          {/* Key Data Nodes */}
                          <circle
                            cx="70"
                            cy="38"
                            r="3.5"
                            fill={graphPrimary}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          <circle
                            cx="210"
                            cy="15"
                            r="4.5"
                            fill={graphPrimary}
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <circle
                            cx="290"
                            cy="25"
                            r="3.5"
                            fill={graphPrimary}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Color Code Pills Display */}
              <div className="preview-color-tokens">
                <div className="token-chip">
                  <span className="token-dot" style={{ backgroundColor: sidebarColor }} />
                  <span className="token-name">Sidebar:</span>
                  <code>{sidebarColor}</code>
                </div>
                <div className="token-chip">
                  <span className="token-dot" style={{ backgroundColor: navbarBg }} />
                  <span className="token-name">Navbar:</span>
                  <code>{navbarBg}</code>
                </div>
                <div className="token-chip">
                  <span className="token-dot" style={{ backgroundColor: cardBg }} />
                  <span className="token-name">Card:</span>
                  <code>{cardBg}</code>
                </div>
                <div className="token-chip">
                  <span className="token-dot" style={{ backgroundColor: graphPrimary }} />
                  <span className="token-name">Graph:</span>
                  <code>{graphPrimary}</code>
                </div>
              </div>
            </div>

            {/* RIGHT: CURATED AI PALETTES GRID */}
            <div className="ai-palettes-panel">
              <div className="ai-palettes-header">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-purple-400" />
                  <strong>Curated AI Color Schemes</strong>
                </div>
                <small className="text-muted-foreground">
                  Click any palette to preview & apply
                </small>
              </div>

              <div className="ai-palettes-grid">
                {aiColorSchemes.map((scheme) => {
                  const isSelected = selectedAiSchemeId === scheme.id;
                  return (
                    <div
                      key={scheme.id}
                      onClick={() => handleApplyAiScheme(scheme)}
                      className={`ai-palette-card ${isSelected ? "active-palette" : ""}`}
                    >
                      <div
                        className="palette-card-banner"
                        style={{ background: scheme.previewGradient }}
                      >
                        <span className="palette-badge">{scheme.badge}</span>
                        {isSelected && (
                          <span className="palette-selected-check">
                            <Check size={14} />
                          </span>
                        )}
                      </div>

                      <div className="palette-card-details">
                        <h4>{scheme.name}</h4>
                        <p>{scheme.tagline}</p>

                        {/* Swatches previews */}
                        <div className="palette-swatches-strip">
                          <span
                            className="swatch-strip-dot"
                            style={{ backgroundColor: scheme.sidebarColor }}
                            title="Sidebar Color"
                          />
                          <span
                            className="swatch-strip-dot"
                            style={{ backgroundColor: scheme.navbarBg }}
                            title="Navbar Surface"
                          />
                          <span
                            className="swatch-strip-dot"
                            style={{ backgroundColor: scheme.cardBg }}
                            title="Cards Surface"
                          />
                          <span
                            className="swatch-strip-dot"
                            style={{ backgroundColor: scheme.graphPrimary }}
                            title="Graph Primary"
                          />
                          <span
                            className="swatch-strip-dot"
                            style={{ backgroundColor: scheme.graphSecondary }}
                            title="Graph Accent"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3. DETAILED COLOR THEME SETTINGS GRID ==================== */}
        <div className="settings-cards-grid">
          {/* ==================== SECTION 1: SIDE BAR COLOR & STYLE ==================== */}
          <section className="settings-card">
            <div className="settings-card-head">
              <span className="card-head-icon blue">
                <SlidersHorizontal size={18} />
              </span>
              <h2>Side Bar Color & Style</h2>
              <span className="card-badge-pill">Navigation</span>
            </div>

            <div className="settings-card-body">
              {/* Sidebar Style Mode Pills */}
              <div className="setting-field-group">
                <label className="field-group-label">Sidebar Style Mode</label>
                <div className="sidebar-mode-pills">
                  <button
                    type="button"
                    className={`sidebar-pill-btn ${sidebarTheme === "Dark Sidebar" ? "active" : ""}`}
                    onClick={() => handleSidebarThemeChange("Dark Sidebar")}
                  >
                    Dark Obsidian
                  </button>
                  <button
                    type="button"
                    className={`sidebar-pill-btn ${sidebarTheme === "Light Sidebar" ? "active" : ""}`}
                    onClick={() => handleSidebarThemeChange("Light Sidebar")}
                  >
                    Light Slate
                  </button>
                  <button
                    type="button"
                    className={`sidebar-pill-btn ${sidebarTheme === "Accent Sidebar" ? "active" : ""}`}
                    onClick={() => handleSidebarThemeChange("Accent Sidebar")}
                  >
                    Accent Gradient
                  </button>
                </div>
              </div>

              {/* Sidebar Color Swatches */}
              <div className="setting-field-group">
                <div className="color-theme-title">
                  <Palette size={15} className="text-blue-400 inline mr-2" />
                  <strong>Sidebar Accent & Highlight Color</strong>
                </div>
                <p className="field-help-text mb-2">
                  Controls active item pills, glowing border accents, badges, and brand highlights
                </p>

                <div className="swatches-palette-container">
                  <div className="swatches-row">
                    {sidebarColorsRow1.map((item, idx) => {
                      const isSelected = sidebarColor.toLowerCase() === item.color.toLowerCase();
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`color-swatch-circle ${isSelected ? "active" : ""}`}
                          style={{ backgroundColor: item.color }}
                          title={item.name}
                          onClick={() => handleSidebarColorChange(item.color)}
                        >
                          {isSelected && <Check size={14} className="swatch-icon" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="swatches-row">
                    {sidebarColorsRow2.map((item, idx) => {
                      const isSelected = sidebarColor.toLowerCase() === item.color.toLowerCase();
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`color-swatch-circle ${isSelected ? "active" : ""}`}
                          style={{ backgroundColor: item.color }}
                          title={item.name}
                          onClick={() => handleSidebarColorChange(item.color)}
                        >
                          {isSelected && <Check size={14} className="swatch-icon" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Color Input */}
                <div className="custom-color-row mt-3">
                  <label className="text-xs font-semibold text-muted-foreground">Custom HEX:</label>
                  <input
                    type="color"
                    value={sidebarColor}
                    onChange={(e) => handleSidebarColorChange(e.target.value)}
                    className="custom-color-picker"
                  />
                  <input
                    type="text"
                    value={sidebarColor}
                    onChange={(e) => handleSidebarColorChange(e.target.value)}
                    className="custom-hex-input"
                    placeholder="#2563eb"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* ==================== SECTION 2: NAVBAR COLOR ==================== */}
          <section className="settings-card">
            <div className="settings-card-head">
              <span className="card-head-icon blue">
                <Sliders size={18} />
              </span>
              <h2>Navbar Color</h2>
              <span className="card-badge-pill">Header Bar</span>
            </div>

            <div className="settings-card-body">
              {/* Navbar Color Presets */}
              <div className="setting-field-group">
                <label className="field-group-label">Navbar Preset Themes</label>
                <div className="preset-chips-grid">
                  {navbarColorPresets.map((preset, idx) => {
                    const isSelected = navbarBg === preset.bg;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`preset-chip-btn ${isSelected ? "active" : ""}`}
                        onClick={() => handleNavbarChange(preset.bg, preset.border, preset.text)}
                      >
                        <span
                          className="chip-color-dot"
                          style={{
                            backgroundColor: preset.bg,
                            border: `1px solid ${preset.border}`,
                          }}
                        />
                        <span>{preset.name}</span>
                        {isSelected && <Check size={13} className="ml-auto text-blue-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Navbar Background and Border Pickers */}
              <div className="setting-field-group mt-3">
                <div className="color-theme-title">
                  <Palette size={15} className="text-blue-400 inline mr-2" />
                  <strong>Custom Navbar Surface & Border</strong>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="custom-color-block">
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">
                      Navbar Background
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={navbarBg.startsWith("#") ? navbarBg : "#090d16"}
                        onChange={(e) =>
                          handleNavbarChange(e.target.value, navbarBorder, navbarText)
                        }
                        className="custom-color-picker"
                      />
                      <input
                        type="text"
                        value={navbarBg}
                        onChange={(e) =>
                          handleNavbarChange(e.target.value, navbarBorder, navbarText)
                        }
                        className="custom-hex-input flex-1"
                      />
                    </div>
                  </div>

                  <div className="custom-color-block">
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">
                      Navbar Border
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={navbarBorder.startsWith("#") ? navbarBorder : "#1e293b"}
                        onChange={(e) => handleNavbarChange(navbarBg, e.target.value, navbarText)}
                        className="custom-color-picker"
                      />
                      <input
                        type="text"
                        value={navbarBorder}
                        onChange={(e) => handleNavbarChange(navbarBg, e.target.value, navbarText)}
                        className="custom-hex-input flex-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== SECTION 3: CARDS COLOR ==================== */}
          <section className="settings-card">
            <div className="settings-card-head">
              <span className="card-head-icon purple">
                <Layers size={18} />
              </span>
              <h2>Cards Color</h2>
              <span className="card-badge-pill">Components</span>
            </div>

            <div className="settings-card-body">
              {/* Card Color Presets */}
              <div className="setting-field-group">
                <label className="field-group-label">Card Surface Presets</label>
                <div className="preset-chips-grid">
                  {cardColorPresets.map((preset, idx) => {
                    const isSelected = cardBg === preset.bg;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`preset-chip-btn ${isSelected ? "active" : ""}`}
                        onClick={() => handleCardsChange(preset.bg, preset.border, preset.fg)}
                      >
                        <span
                          className="chip-color-dot"
                          style={{
                            backgroundColor: preset.bg,
                            border: `1px solid ${preset.border}`,
                          }}
                        />
                        <span>{preset.name}</span>
                        {isSelected && <Check size={13} className="ml-auto text-purple-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Card Surface and Border Pickers */}
              <div className="setting-field-group mt-3">
                <div className="color-theme-title">
                  <Palette size={15} className="text-purple-400 inline mr-2" />
                  <strong>Custom Card Surface & Border</strong>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="custom-color-block">
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">
                      Card Surface
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={cardBg.startsWith("#") ? cardBg : "#111827"}
                        onChange={(e) => handleCardsChange(e.target.value, cardBorder, cardFg)}
                        className="custom-color-picker"
                      />
                      <input
                        type="text"
                        value={cardBg}
                        onChange={(e) => handleCardsChange(e.target.value, cardBorder, cardFg)}
                        className="custom-hex-input flex-1"
                      />
                    </div>
                  </div>

                  <div className="custom-color-block">
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">
                      Card Border
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={cardBorder.startsWith("#") ? cardBorder : "#1e293b"}
                        onChange={(e) => handleCardsChange(cardBg, e.target.value, cardFg)}
                        className="custom-color-picker"
                      />
                      <input
                        type="text"
                        value={cardBorder}
                        onChange={(e) => handleCardsChange(cardBg, e.target.value, cardFg)}
                        className="custom-hex-input flex-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== SECTION 4: GRAPH COLOR ==================== */}
          <section className="settings-card">
            <div className="settings-card-head">
              <span className="card-head-icon green">
                <BarChart3 size={18} />
              </span>
              <h2>Graph & Analytics Color</h2>
              <span className="card-badge-pill">Visualizations</span>
            </div>

            <div className="settings-card-body">
              {/* Graph Presets */}
              <div className="setting-field-group">
                <label className="field-group-label">Chart Palette Presets</label>
                <div className="preset-chips-grid">
                  {graphColorPresets.map((preset, idx) => {
                    const isSelected = graphPrimary === preset.primary;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`preset-chip-btn ${isSelected ? "active" : ""}`}
                        onClick={() => handleGraphChange(preset.primary, preset.secondary)}
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="chip-color-dot"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span
                            className="chip-color-dot"
                            style={{ backgroundColor: preset.secondary }}
                          />
                        </div>
                        <span>{preset.name}</span>
                        {isSelected && <Check size={13} className="ml-auto text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Graph Primary & Secondary Pickers */}
              <div className="setting-field-group mt-3">
                <div className="color-theme-title">
                  <Palette size={15} className="text-emerald-400 inline mr-2" />
                  <strong>Custom Graph Colors</strong>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="custom-color-block">
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">
                      Primary Stroke (Chart 1)
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={graphPrimary}
                        onChange={(e) => handleGraphChange(e.target.value, graphSecondary)}
                        className="custom-color-picker"
                      />
                      <input
                        type="text"
                        value={graphPrimary}
                        onChange={(e) => handleGraphChange(e.target.value, graphSecondary)}
                        className="custom-hex-input flex-1"
                      />
                    </div>
                  </div>

                  <div className="custom-color-block">
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">
                      Secondary Accent (Chart 2)
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={graphSecondary}
                        onChange={(e) => handleGraphChange(graphPrimary, e.target.value)}
                        className="custom-color-picker"
                      />
                      <input
                        type="text"
                        value={graphSecondary}
                        onChange={(e) => handleGraphChange(graphPrimary, e.target.value)}
                        className="custom-hex-input flex-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== SECTION 5: PAGE SETTING OF ADMIN DASHBOARD & COMPONENTS ==================== */}
          <section className="settings-card full-width-card">
            <div className="settings-card-head">
              <span className="card-head-icon blue">
                <LayoutDashboard size={18} />
              </span>
              <h2>Page Setting of Admin Dashboard & Components</h2>
              <span className="card-badge-pill">Layout & Geometry</span>
            </div>

            <div className="settings-card-body dashboard-layout-grid">
              {/* Corner Radius Controls */}
              <div className="setting-field-group">
                <label className="field-group-label">Component Corner Radius (--radius)</label>
                <p className="field-help-text mb-2">
                  Controls roundness across cards, action buttons, modals, badges, and search inputs
                </p>

                <div className="radius-selector-pills">
                  {radiusPresets.map((preset) => {
                    const isSelected = cornerRadius === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        className={`radius-pill-btn ${isSelected ? "active" : ""}`}
                        onClick={() => handleRadiusChange(preset.value)}
                      >
                        <span
                          className="radius-shape-preview"
                          style={{ borderRadius: preset.value }}
                        />
                        <span>{preset.name}</span>
                        {isSelected && <Check size={13} className="ml-1 text-blue-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Mode & Light / Dark Switch */}
              <div className="setting-field-group">
                <label className="field-group-label">Dashboard Theme Mode</label>
                <p className="field-help-text mb-2">
                  Select preferred surface appearance or sync with system preferences
                </p>

                <div className="theme-mode-pills">
                  <button
                    type="button"
                    className={`theme-mode-pill-btn ${themeMode === "Dark" ? "active" : ""}`}
                    onClick={() => handleThemeModeSelect("Dark")}
                  >
                    <Moon size={14} className="text-purple-400" />
                    <span>Dark Mode</span>
                  </button>
                  <button
                    type="button"
                    className={`theme-mode-pill-btn ${themeMode === "Light" ? "active" : ""}`}
                    onClick={() => handleThemeModeSelect("Light")}
                  >
                    <Sun size={14} className="text-amber-400" />
                    <span>Light Mode</span>
                  </button>
                  <button
                    type="button"
                    className={`theme-mode-pill-btn ${themeMode === "System" ? "active" : ""}`}
                    onClick={() => handleThemeModeSelect("System")}
                  >
                    <Laptop size={14} className="text-blue-400" />
                    <span>System Sync</span>
                  </button>
                </div>
              </div>

              {/* Landmark Wallpaper Backdrop Toggle */}
              <div className="setting-toggle-row">
                <div className="toggle-label-wrap">
                  <div className="toggle-title-line">
                    <ImageIcon size={16} className="text-emerald-400 inline mr-2" />
                    <strong>Landmark Background Wallpaper</strong>
                  </div>
                  <p className="toggle-help-text">
                    Display elegant translucent landmark backdrop behind dashboard cards and tables
                  </p>
                </div>

                <label className="theme-switch-toggle" aria-label="Toggle landmark wallpaper">
                  <input type="checkbox" checked={landmarkBg} onChange={handleToggleLandmarkBg} />
                  <span className="theme-switch-slider" />
                </label>
              </div>

              {/* Smooth Page Transitions Toggle */}
              <div className="setting-toggle-row pt-2">
                <div className="toggle-label-wrap">
                  <div className="toggle-title-line">
                    <Activity size={16} className="text-blue-400 inline mr-2" />
                    <strong>Smooth Page Transitions & Micro-Animations</strong>
                  </div>
                  <p className="toggle-help-text">
                    Enable high-performance fade and slide transitions between leaf routes and admin
                    pages
                  </p>
                </div>

                <label className="theme-switch-toggle" aria-label="Toggle page transitions">
                  <input
                    type="checkbox"
                    checked={pageTransitions}
                    onChange={(e) => {
                      setPageTransitions(e.target.checked);
                      toast.success(
                        `Page transitions ${e.target.checked ? "enabled" : "disabled"}`,
                      );
                    }}
                  />
                  <span className="theme-switch-slider" />
                </label>
              </div>
            </div>
          </section>
        </div>

        {/* ==================== 4. BOTTOM ACTION BUTTONS BAR ==================== */}
        <div className="theme-settings-bottom-actions">
          <Button
            type="button"
            variant="outline"
            onClick={handleResetDefaults}
            className="theme-reset-btn"
          >
            <RotateCcw size={15} />
            <span>Reset Defaults</span>
          </Button>

          <Button type="submit" className="theme-save-btn">
            <Check size={16} />
            <span>Save & Apply Changes</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
