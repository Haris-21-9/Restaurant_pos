'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export interface ComponentStyle {
  bgColor: string;
  gradient: string;
  isGradient: boolean;
  borderColor?: string;
}

export interface PageStyleSettings {
  navbar: ComponentStyle;
  sidebar: ComponentStyle;
  sections: ComponentStyle;
  accentColor: string;
  activePreset: string;
}

export const STYLE_PRESETS: Record<
  string,
  {
    name: string;
    description: string;
    previewGradient: string;
    light: PageStyleSettings;
    dark: PageStyleSettings;
  }
> = {
  default: {
    name: 'Clean Terminal',
    description: 'Minimalist balanced monochrome interface with sky accents',
    previewGradient: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
    light: {
      activePreset: 'default',
      accentColor: '#0284c7',
      navbar: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
        isGradient: false,
        borderColor: 'rgba(0, 0, 0, 0.08)',
      },
      sidebar: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
        isGradient: false,
        borderColor: 'rgba(0, 0, 0, 0.08)',
      },
      sections: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
        isGradient: false,
        borderColor: 'rgba(0, 0, 0, 0.09)',
      },
    },
    dark: {
      activePreset: 'default',
      accentColor: '#38bdf8',
      navbar: {
        bgColor: '#030712',
        gradient: 'linear-gradient(135deg, #030712 0%, #0b1120 100%)',
        isGradient: false,
        borderColor: 'rgba(255, 255, 255, 0.08)',
      },
      sidebar: {
        bgColor: '#030712',
        gradient: 'linear-gradient(180deg, #030712 0%, #0b1120 100%)',
        isGradient: false,
        borderColor: 'rgba(255, 255, 255, 0.08)',
      },
      sections: {
        bgColor: '#0b1120',
        gradient: 'linear-gradient(135deg, #0b1120 0%, #0f172a 100%)',
        isGradient: false,
        borderColor: 'rgba(255, 255, 255, 0.08)',
      },
    },
  },
  oceanic: {
    name: 'Oceanic Aurora',
    description: 'Deep marine navy, cerulean and cyan gradient atmosphere',
    previewGradient: 'linear-gradient(135deg, #0369a1 0%, #06b6d4 100%)',
    light: {
      activePreset: 'oceanic',
      accentColor: '#0284c7',
      navbar: {
        bgColor: '#f0f9ff',
        gradient: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
        isGradient: true,
        borderColor: 'rgba(2, 132, 199, 0.25)',
      },
      sidebar: {
        bgColor: '#e0f2fe',
        gradient: 'linear-gradient(180deg, #e0f2fe 0%, #f0f9ff 100%)',
        isGradient: true,
        borderColor: 'rgba(2, 132, 199, 0.2)',
      },
      sections: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%)',
        isGradient: true,
        borderColor: 'rgba(2, 132, 199, 0.2)',
      },
    },
    dark: {
      activePreset: 'oceanic',
      accentColor: '#38bdf8',
      navbar: {
        bgColor: '#082f49',
        gradient: 'linear-gradient(135deg, #082f49 0%, #0c4a6e 50%, #0369a1 100%)',
        isGradient: true,
        borderColor: 'rgba(56, 189, 248, 0.25)',
      },
      sidebar: {
        bgColor: '#022c43',
        gradient: 'linear-gradient(180deg, #022c43 0%, #082f49 50%, #0c4a6e 100%)',
        isGradient: true,
        borderColor: 'rgba(56, 189, 248, 0.2)',
      },
      sections: {
        bgColor: '#082f49',
        gradient: 'linear-gradient(135deg, #082f49 0%, #0f172a 100%)',
        isGradient: true,
        borderColor: 'rgba(56, 189, 248, 0.25)',
      },
    },
  },
  emerald: {
    name: 'Midnight Emerald',
    description: 'Lush forest greens and northern emerald lights',
    previewGradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
    light: {
      activePreset: 'emerald',
      accentColor: '#059669',
      navbar: {
        bgColor: '#ecfdf5',
        gradient: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)',
        isGradient: true,
        borderColor: 'rgba(5, 150, 105, 0.25)',
      },
      sidebar: {
        bgColor: '#ecfdf5',
        gradient: 'linear-gradient(180deg, #d1fae5 0%, #ecfdf5 100%)',
        isGradient: true,
        borderColor: 'rgba(5, 150, 105, 0.2)',
      },
      sections: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
        isGradient: true,
        borderColor: 'rgba(5, 150, 105, 0.2)',
      },
    },
    dark: {
      activePreset: 'emerald',
      accentColor: '#34d399',
      navbar: {
        bgColor: '#022c22',
        gradient: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #047857 100%)',
        isGradient: true,
        borderColor: 'rgba(52, 211, 153, 0.25)',
      },
      sidebar: {
        bgColor: '#022c22',
        gradient: 'linear-gradient(180deg, #022c22 0%, #064e3b 100%)',
        isGradient: true,
        borderColor: 'rgba(52, 211, 153, 0.2)',
      },
      sections: {
        bgColor: '#064e3b',
        gradient: 'linear-gradient(135deg, #064e3b 0%, #022c22 100%)',
        isGradient: true,
        borderColor: 'rgba(52, 211, 153, 0.25)',
      },
    },
  },
  cyber: {
    name: 'Cyberpunk Violet',
    description: 'Electric violet, magenta and neon night pulses',
    previewGradient: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
    light: {
      activePreset: 'cyber',
      accentColor: '#7c3aed',
      navbar: {
        bgColor: '#faf5ff',
        gradient: 'linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 100%)',
        isGradient: true,
        borderColor: 'rgba(124, 58, 237, 0.25)',
      },
      sidebar: {
        bgColor: '#faf5ff',
        gradient: 'linear-gradient(180deg, #f3e8ff 0%, #faf5ff 100%)',
        isGradient: true,
        borderColor: 'rgba(124, 58, 237, 0.2)',
      },
      sections: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(135deg, #ffffff 0%, #faf5ff 100%)',
        isGradient: true,
        borderColor: 'rgba(124, 58, 237, 0.2)',
      },
    },
    dark: {
      activePreset: 'cyber',
      accentColor: '#c084fc',
      navbar: {
        bgColor: '#2e1065',
        gradient: 'linear-gradient(135deg, #2e1065 0%, #581c87 50%, #7c3aed 100%)',
        isGradient: true,
        borderColor: 'rgba(192, 132, 252, 0.25)',
      },
      sidebar: {
        bgColor: '#1e0845',
        gradient: 'linear-gradient(180deg, #1e0845 0%, #2e1065 50%, #4c1d95 100%)',
        isGradient: true,
        borderColor: 'rgba(192, 132, 252, 0.2)',
      },
      sections: {
        bgColor: '#2e1065',
        gradient: 'linear-gradient(135deg, #2e1065 0%, #17072b 100%)',
        isGradient: true,
        borderColor: 'rgba(192, 132, 252, 0.25)',
      },
    },
  },
  sunset: {
    name: 'Sunset Crimson',
    description: 'Warm glowing amber, ruby flame and twilight gradients',
    previewGradient: 'linear-gradient(135deg, #ea580c 0%, #e11d48 100%)',
    light: {
      activePreset: 'sunset',
      accentColor: '#ea580c',
      navbar: {
        bgColor: '#fff7ed',
        gradient: 'linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%)',
        isGradient: true,
        borderColor: 'rgba(234, 88, 12, 0.25)',
      },
      sidebar: {
        bgColor: '#fff7ed',
        gradient: 'linear-gradient(180deg, #ffedd5 0%, #fff7ed 100%)',
        isGradient: true,
        borderColor: 'rgba(234, 88, 12, 0.2)',
      },
      sections: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)',
        isGradient: true,
        borderColor: 'rgba(234, 88, 12, 0.2)',
      },
    },
    dark: {
      activePreset: 'sunset',
      accentColor: '#fb923c',
      navbar: {
        bgColor: '#431407',
        gradient: 'linear-gradient(135deg, #431407 0%, #7c2d12 50%, #c2410c 100%)',
        isGradient: true,
        borderColor: 'rgba(251, 146, 60, 0.25)',
      },
      sidebar: {
        bgColor: '#2a0a03',
        gradient: 'linear-gradient(180deg, #2a0a03 0%, #431407 50%, #7c2d12 100%)',
        isGradient: true,
        borderColor: 'rgba(251, 146, 60, 0.2)',
      },
      sections: {
        bgColor: '#431407',
        gradient: 'linear-gradient(135deg, #431407 0%, #1f0702 100%)',
        isGradient: true,
        borderColor: 'rgba(251, 146, 60, 0.25)',
      },
    },
  },
  obsidian: {
    name: 'Obsidian Stealth',
    description: 'Ultra dark futuristic sleek glass with razor-sharp borders',
    previewGradient: 'linear-gradient(135deg, #18181b 0%, #3f3f46 100%)',
    light: {
      activePreset: 'obsidian',
      accentColor: '#09090b',
      navbar: {
        bgColor: '#f4f4f5',
        gradient: 'linear-gradient(135deg, #f4f4f5 0%, #e4e4e7 100%)',
        isGradient: false,
        borderColor: 'rgba(0, 0, 0, 0.12)',
      },
      sidebar: {
        bgColor: '#f4f4f5',
        gradient: 'linear-gradient(180deg, #f4f4f5 0%, #e4e4e7 100%)',
        isGradient: false,
        borderColor: 'rgba(0, 0, 0, 0.12)',
      },
      sections: {
        bgColor: '#ffffff',
        gradient: 'linear-gradient(135deg, #ffffff 0%, #f4f4f5 100%)',
        isGradient: false,
        borderColor: 'rgba(0, 0, 0, 0.12)',
      },
    },
    dark: {
      activePreset: 'obsidian',
      accentColor: '#38bdf8',
      navbar: {
        bgColor: '#09090b',
        gradient: 'linear-gradient(135deg, #09090b 0%, #18181b 100%)',
        isGradient: true,
        borderColor: 'rgba(255, 255, 255, 0.12)',
      },
      sidebar: {
        bgColor: '#09090b',
        gradient: 'linear-gradient(180deg, #09090b 0%, #18181b 100%)',
        isGradient: true,
        borderColor: 'rgba(255, 255, 255, 0.12)',
      },
      sections: {
        bgColor: '#18181b',
        gradient: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
        isGradient: true,
        borderColor: 'rgba(255, 255, 255, 0.12)',
      },
    },
  },
};

interface PageStyleContextType {
  styles: PageStyleSettings;
  updateNavbarStyle: (updates: Partial<ComponentStyle>) => void;
  updateSidebarStyle: (updates: Partial<ComponentStyle>) => void;
  updateSectionsStyle: (updates: Partial<ComponentStyle>) => void;
  updateAccentColor: (color: string) => void;
  applyPreset: (presetKey: string) => void;
  resetToDefaults: () => void;
}

const PageStyleContext = createContext<PageStyleContextType | undefined>(undefined);

export function PageStyleProvider({ children }: { children: React.ReactNode }) {
  const [styleSettings, setStyleSettings] = useState<PageStyleSettings>(
    STYLE_PRESETS.default.light
  );

  // Apply CSS variables to root element
  const applyCssVariables = useCallback((settings: PageStyleSettings) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    // Navbar
    if (settings.navbar.isGradient && settings.navbar.gradient) {
      root.style.setProperty('--bg-header', settings.navbar.gradient);
      root.style.setProperty('--header-gradient', settings.navbar.gradient);
    } else {
      root.style.setProperty('--bg-header', settings.navbar.bgColor);
      root.style.removeProperty('--header-gradient');
    }

    // Sidebar
    if (settings.sidebar.isGradient && settings.sidebar.gradient) {
      root.style.setProperty('--bg-sidebar', settings.sidebar.gradient);
      root.style.setProperty('--sidebar-gradient', settings.sidebar.gradient);
    } else {
      root.style.setProperty('--bg-sidebar', settings.sidebar.bgColor);
      root.style.removeProperty('--sidebar-gradient');
    }

    // Sections / Cards
    if (settings.sections.isGradient && settings.sections.gradient) {
      root.style.setProperty('--bg-card', settings.sections.bgColor);
      root.style.setProperty('--card-gradient', settings.sections.gradient);
    } else {
      root.style.setProperty('--bg-card', settings.sections.bgColor);
      root.style.removeProperty('--card-gradient');
    }

    if (settings.sections.borderColor) {
      root.style.setProperty('--border-color', settings.sections.borderColor);
    }

    // Accent
    if (settings.accentColor) {
      root.style.setProperty('--accent-color', settings.accentColor);
    }
  }, []);

  // Hydrate from localStorage on initial load
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const saved = localStorage.getItem('restaurant_manager_page_style');
      if (saved) {
        const parsed = JSON.parse(saved);
        setStyleSettings(parsed);
        applyCssVariables(parsed);
        return;
      }
    } catch {
      // Ignore JSON error
    }

    // Default based on current html class
    const isDark = document.documentElement.classList.contains('dark');
    const defaultSettings = isDark ? STYLE_PRESETS.default.dark : STYLE_PRESETS.default.light;
    setStyleSettings(defaultSettings);
    applyCssVariables(defaultSettings);
  }, [applyCssVariables]);

  const saveAndApply = useCallback(
    (newSettings: PageStyleSettings) => {
      setStyleSettings(newSettings);
      applyCssVariables(newSettings);
      if (typeof window !== 'undefined') {
        localStorage.setItem('restaurant_manager_page_style', JSON.stringify(newSettings));
      }
    },
    [applyCssVariables]
  );

  const updateNavbarStyle = useCallback(
    (updates: Partial<ComponentStyle>) => {
      saveAndApply({
        ...styleSettings,
        activePreset: 'custom',
        navbar: {
          ...styleSettings.navbar,
          ...updates,
        },
      });
    },
    [styleSettings, saveAndApply]
  );

  const updateSidebarStyle = useCallback(
    (updates: Partial<ComponentStyle>) => {
      saveAndApply({
        ...styleSettings,
        activePreset: 'custom',
        sidebar: {
          ...styleSettings.sidebar,
          ...updates,
        },
      });
    },
    [styleSettings, saveAndApply]
  );

  const updateSectionsStyle = useCallback(
    (updates: Partial<ComponentStyle>) => {
      saveAndApply({
        ...styleSettings,
        activePreset: 'custom',
        sections: {
          ...styleSettings.sections,
          ...updates,
        },
      });
    },
    [styleSettings, saveAndApply]
  );

  const updateAccentColor = useCallback(
    (color: string) => {
      saveAndApply({
        ...styleSettings,
        activePreset: 'custom',
        accentColor: color,
      });
    },
    [styleSettings, saveAndApply]
  );

  const applyPreset = useCallback(
    (presetKey: string) => {
      const preset = STYLE_PRESETS[presetKey];
      if (!preset) return;
      const isDark =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');
      const target = isDark ? preset.dark : preset.light;
      saveAndApply({ ...target, activePreset: presetKey });
    },
    [saveAndApply]
  );

  const resetToDefaults = useCallback(() => {
    const isDark =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark');
    const defaultTarget = isDark ? STYLE_PRESETS.default.dark : STYLE_PRESETS.default.light;
    saveAndApply(defaultTarget);
  }, [saveAndApply]);

  return (
    <PageStyleContext.Provider
      value={{
        styles: styleSettings,
        updateNavbarStyle,
        updateSidebarStyle,
        updateSectionsStyle,
        updateAccentColor,
        applyPreset,
        resetToDefaults,
      }}
    >
      {children}
    </PageStyleContext.Provider>
  );
}

export function usePageStyle() {
  const context = useContext(PageStyleContext);
  if (!context) {
    throw new Error('usePageStyle must be used within a PageStyleProvider');
  }
  return context;
}
