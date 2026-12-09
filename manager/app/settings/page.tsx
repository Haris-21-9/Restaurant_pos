'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ManagerLayoutShell from '@/components/ManagerLayoutShell';
import { useTheme } from '@/context/ThemeContext';
import { usePageStyle, STYLE_PRESETS } from '@/context/PageStyleContext';
import styles from './page.module.css';
import {
  Sun,
  Moon,
  Sparkles,
  Sliders,
  Check,
  RotateCcw,
  Layout,
  Layers,
  Palette,
  ArrowLeft,
  CheckCircle2,
  Brush,
  Settings,
} from 'lucide-react';

// Curated solid colors for quick selection
const SOLID_COLOR_PALETTES = {
  navbar: [
    { label: 'Clean White', value: '#ffffff' },
    { label: 'Light Slate', value: '#f8fafc' },
    { label: 'Charcoal', value: '#18181b' },
    { label: 'Deep Midnight', value: '#030712' },
    { label: 'Navy Slate', value: '#0f172a' },
    { label: 'Dark Cyan', value: '#082f49' },
  ],
  sidebar: [
    { label: 'Clean White', value: '#ffffff' },
    { label: 'Light Slate', value: '#f1f5f9' },
    { label: 'Obsidian Black', value: '#09090b' },
    { label: 'Deep Midnight', value: '#030712' },
    { label: 'Deep Indigo', value: '#1e1b4b' },
    { label: 'Forest Green', value: '#022c22' },
  ],
  sections: [
    { label: 'Pure White', value: '#ffffff' },
    { label: 'Off White', value: '#f8fafc' },
    { label: 'Dark Slate Card', value: '#0b1120' },
    { label: 'Charcoal Zinc', value: '#18181b' },
    { label: 'Deep Ocean Card', value: '#082f49' },
    { label: 'Midnight Card', value: '#0f172a' },
  ],
  accents: [
    { label: 'Sky Blue', value: '#0284c7' },
    { label: 'Electric Cyan', value: '#06b6d4' },
    { label: 'Emerald Green', value: '#10b981' },
    { label: 'Cyber Violet', value: '#8b5cf6' },
    { label: 'Sunset Amber', value: '#ea580c' },
    { label: 'Rose Crimson', value: '#e11d48' },
  ],
};

// Curated gradient options
const GRADIENT_OPTIONS = {
  navbar: [
    { label: 'Ocean Sky', value: 'linear-gradient(135deg, #0369a1 0%, #082f49 100%)' },
    { label: 'Emerald Glow', value: 'linear-gradient(135deg, #047857 0%, #022c22 100%)' },
    { label: 'Cyber Violet', value: 'linear-gradient(135deg, #581c87 0%, #2e1065 100%)' },
    { label: 'Sunset Amber', value: 'linear-gradient(135deg, #c2410c 0%, #431407 100%)' },
    { label: 'Obsidian Glass', value: 'linear-gradient(135deg, #09090b 0%, #18181b 100%)' },
    { label: 'Frosted Glass', value: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(241, 245, 249, 0.85) 100%)' },
  ],
  sidebar: [
    { label: 'Deep Marine', value: 'linear-gradient(180deg, #022c43 0%, #082f49 50%, #0c4a6e 100%)' },
    { label: 'Forest Depths', value: 'linear-gradient(180deg, #022c22 0%, #064e3b 50%, #047857 100%)' },
    { label: 'Purple Void', value: 'linear-gradient(180deg, #1e0845 0%, #2e1065 50%, #4c1d95 100%)' },
    { label: 'Amber Twilight', value: 'linear-gradient(180deg, #2a0a03 0%, #431407 50%, #7c2d12 100%)' },
    { label: 'Obsidian Sleek', value: 'linear-gradient(180deg, #09090b 0%, #18181b 100%)' },
    { label: 'Clean White Fade', value: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)' },
  ],
  sections: [
    { label: 'Ocean Glass', value: 'linear-gradient(135deg, rgba(8, 47, 73, 0.7) 0%, rgba(12, 74, 110, 0.4) 100%)' },
    { label: 'Emerald Glass', value: 'linear-gradient(135deg, rgba(6, 78, 59, 0.6) 0%, rgba(4, 120, 87, 0.3) 100%)' },
    { label: 'Violet Glass', value: 'linear-gradient(135deg, rgba(88, 28, 135, 0.6) 0%, rgba(126, 34, 206, 0.3) 100%)' },
    { label: 'Amber Flame', value: 'linear-gradient(135deg, rgba(124, 45, 18, 0.6) 0%, rgba(194, 65, 12, 0.3) 100%)' },
    { label: 'Zinc Stealth', value: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)' },
    { label: 'Soft Pure White', value: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)' },
  ],
};

export default function PageSettingsPage() {
  const { theme, setTheme } = useTheme();
  const {
    styles: pageStyles,
    updateNavbarStyle,
    updateSidebarStyle,
    updateSectionsStyle,
    updateAccentColor,
    applyPreset,
    resetToDefaults,
  } = usePageStyle();

  const [savedFeedback, setSavedFeedback] = useState(false);

  const handlePresetSelect = (presetKey: string) => {
    applyPreset(presetKey);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleReset = () => {
    resetToDefaults();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  return (
    <ManagerLayoutShell
      activeNavTab="settings"
      urgentTicketsCount={0}
      activeOrdersCount={0}
      activeStaffCount={0}
    >
      <div className={styles.settingsContainer}>
        {/* Header Banner */}
        <section className={styles.headerBanner} aria-label="Page Settings Header">
          <div className={styles.headerLeft}>
            <div className={styles.faviconBadge}>
              <Settings className="w-6 h-6 text-sky-400" />
            </div>
            <div>
              <h1 className={styles.headerTitle}>Page Appearance & Color Settings</h1>
              <p className={styles.headerSubtitle}>
                Customize theme mode, navbar, sidebar, dashboard sections, and gradient color schemes.
              </p>
            </div>
          </div>

          <div className={styles.headerActions}>
            <Link href="/" className={styles.backBtn}>
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </Link>
            <button
              type="button"
              className={styles.resetBtn}
              onClick={handleReset}
              title="Reset all colors and gradients to defaults"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {savedFeedback && (
          <div className={styles.toastSuccess}>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Page styling and gradient color scheme applied successfully!</span>
          </div>
        )}

        {/* Live Miniature Layout Preview Box */}
        <section className={styles.previewSection} aria-label="Live Layout Preview">
          <div className={styles.previewHeader}>
            <span className={styles.previewTitle}>
              <Layout className="w-4 h-4 text-sky-400" />
              <span>Live Layout Preview (Real-Time Color Scheme & Gradients)</span>
            </span>
            <span className={styles.previewLiveTag}>Live Feedback</span>
          </div>

          <div className={styles.miniViewport}>
            {/* Miniature Sidebar */}
            <div
              className={styles.miniSidebar}
              style={{
                background: pageStyles.sidebar.isGradient
                  ? pageStyles.sidebar.gradient
                  : pageStyles.sidebar.bgColor,
              }}
            >
              <div className={`${styles.miniSidebarItem} ${styles.miniSidebarItemActive}`} />
              <div className={styles.miniSidebarItem} />
              <div className={styles.miniSidebarItem} />
              <div className={styles.miniSidebarItem} />
            </div>

            {/* Miniature Main Area */}
            <div className={styles.miniMain}>
              {/* Miniature Navbar */}
              <div
                className={styles.miniNavbar}
                style={{
                  background: pageStyles.navbar.isGradient
                    ? pageStyles.navbar.gradient
                    : pageStyles.navbar.bgColor,
                }}
              >
                <div style={{ width: '40px', height: '10px', borderRadius: '4px', background: 'rgba(255,255,255,0.3)' }} />
                <div className={styles.miniNavbarDot} style={{ background: pageStyles.accentColor }} />
              </div>

              {/* Miniature Dashboard Cards */}
              <div className={styles.miniDashboard}>
                {[1, 2, 3].map((cardId) => (
                  <div
                    key={cardId}
                    className={styles.miniCard}
                    style={{
                      background: pageStyles.sections.isGradient
                        ? pageStyles.sections.gradient
                        : pageStyles.sections.bgColor,
                      borderColor: pageStyles.sections.borderColor,
                    }}
                  >
                    <div className={styles.miniCardBar} style={{ background: pageStyles.accentColor }} />
                    <div style={{ width: '80%', height: '6px', borderRadius: '2px', background: 'rgba(255,255,255,0.15)' }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Curated One-Click Gradient Themes */}
        <section className={styles.settingsCard} aria-label="Gradient Presets">
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>
              <Sparkles className={styles.cardIcon} />
              <span>Curated Gradient Color Schemes (One-Click Palettes)</span>
            </span>
            <span className={styles.cardBadge}>6 Presets</span>
          </div>

          <div className={styles.presetsGrid}>
            {Object.entries(STYLE_PRESETS).map(([key, preset]) => {
              const isSelected = pageStyles.activePreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`${styles.presetCard} ${isSelected ? styles.presetCardActive : ''}`}
                  onClick={() => handlePresetSelect(key)}
                  id={`preset-${key}`}
                >
                  <div
                    className={styles.presetGradientBar}
                    style={{ background: preset.previewGradient }}
                  />
                  <div className={styles.presetName}>
                    {preset.name} {isSelected && '✓'}
                  </div>
                  <div className={styles.presetDesc}>{preset.description}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Global Theme Mode */}
        <section className={styles.settingsCard} aria-label="Theme Selection">
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>
              <Sun className={styles.cardIcon} />
              <span>Global Theme Mode</span>
            </span>
            <span className={styles.cardBadge}>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </div>

          <div className={styles.themeGrid}>
            <div
              className={`${styles.themeOption} ${theme === 'light' ? styles.themeOptionActive : ''}`}
              onClick={() => setTheme('light')}
              role="button"
              tabIndex={0}
              id="theme-option-light"
            >
              <Sun className="w-5 h-5 text-amber-500" />
              <div className={styles.themeOptionText}>
                <span className={styles.themeOptionTitle}>Light Theme {theme === 'light' && '✓'}</span>
                <span className={styles.themeOptionSub}>Clean crisp daytime interface</span>
              </div>
            </div>

            <div
              className={`${styles.themeOption} ${theme === 'dark' ? styles.themeOptionActive : ''}`}
              onClick={() => setTheme('dark')}
              role="button"
              tabIndex={0}
              id="theme-option-dark"
            >
              <Moon className="w-5 h-5 text-sky-400" />
              <div className={styles.themeOptionText}>
                <span className={styles.themeOptionTitle}>Dark Theme {theme === 'dark' && '✓'}</span>
                <span className={styles.themeOptionSub}>Sleek low-glare evening interface</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2-Column Customization Grid */}
        <div className={styles.sectionsGrid}>
          {/* Navbar Color Scheme & Gradients */}
          <section className={styles.settingsCard} aria-label="Navbar Settings">
            <div className={styles.cardHeader}>
              <span className={styles.cardTitle}>
                <Layout className={styles.cardIcon} />
                <span>Navbar Color Scheme</span>
              </span>
              <span className={styles.cardBadge}>Header</span>
            </div>

            {/* Gradient Toggle */}
            <div className={styles.gradientToggleRow}>
              <span className={styles.toggleLabel}>
                <Brush className="w-4 h-4 text-sky-400" />
                <span>Enable Navbar Gradient</span>
              </span>
              <label className={styles.switch}>
                <input
                  type="checkbox"
                  checked={pageStyles.navbar.isGradient}
                  onChange={(e) => updateNavbarStyle({ isGradient: e.target.checked })}
                />
                <span className={styles.slider} />
              </label>
            </div>

            {/* Navbar Gradient Options */}
            {pageStyles.navbar.isGradient ? (
              <div className={styles.swatchesRow}>
                <span className={styles.swatchesLabel}>Select Navbar Gradient</span>
                <div className={styles.gradientSwatches}>
                  {GRADIENT_OPTIONS.navbar.map((g, idx) => {
                    const isSelected = pageStyles.navbar.gradient === g.value;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`${styles.gradientPill} ${isSelected ? styles.gradientPillActive : ''}`}
                        style={{ background: g.value }}
                        onClick={() => updateNavbarStyle({ gradient: g.value })}
                        title={g.label}
                      >
                        {isSelected && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Solid Color Swatches */
              <div className={styles.swatchesRow}>
                <span className={styles.swatchesLabel}>Navbar Background Color</span>
                <div className={styles.colorSwatches}>
                  {SOLID_COLOR_PALETTES.navbar.map((c, idx) => {
                    const isSelected = pageStyles.navbar.bgColor === c.value;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`${styles.colorCircle} ${isSelected ? styles.colorCircleActive : ''}`}
                        style={{ backgroundColor: c.value }}
                        onClick={() => updateNavbarStyle({ bgColor: c.value })}
                        title={c.label}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-sky-400" />}
                      </button>
                    );
                  })}
                </div>
                <div className={styles.customColorRow}>
                  <input
                    type="color"
                    value={pageStyles.navbar.bgColor.startsWith('#') ? pageStyles.navbar.bgColor : '#ffffff'}
                    onChange={(e) => updateNavbarStyle({ bgColor: e.target.value })}
                    className={styles.customColorInput}
                    title="Custom Color"
                  />
                  <span className={styles.customColorText}>Custom: {pageStyles.navbar.bgColor}</span>
                </div>
              </div>
            )}
          </section>

          {/* Sidebar Color Scheme & Gradients */}
          <section className={styles.settingsCard} aria-label="Sidebar Settings">
            <div className={styles.cardHeader}>
              <span className={styles.cardTitle}>
                <Sliders className={styles.cardIcon} />
                <span>Sidebar Color Scheme</span>
              </span>
              <span className={styles.cardBadge}>Navigation</span>
            </div>

            {/* Gradient Toggle */}
            <div className={styles.gradientToggleRow}>
              <span className={styles.toggleLabel}>
                <Brush className="w-4 h-4 text-sky-400" />
                <span>Enable Sidebar Gradient</span>
              </span>
              <label className={styles.switch}>
                <input
                  type="checkbox"
                  checked={pageStyles.sidebar.isGradient}
                  onChange={(e) => updateSidebarStyle({ isGradient: e.target.checked })}
                />
                <span className={styles.slider} />
              </label>
            </div>

            {/* Sidebar Gradient Options */}
            {pageStyles.sidebar.isGradient ? (
              <div className={styles.swatchesRow}>
                <span className={styles.swatchesLabel}>Select Sidebar Gradient</span>
                <div className={styles.gradientSwatches}>
                  {GRADIENT_OPTIONS.sidebar.map((g, idx) => {
                    const isSelected = pageStyles.sidebar.gradient === g.value;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`${styles.gradientPill} ${isSelected ? styles.gradientPillActive : ''}`}
                        style={{ background: g.value }}
                        onClick={() => updateSidebarStyle({ gradient: g.value })}
                        title={g.label}
                      >
                        {isSelected && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Solid Color Swatches */
              <div className={styles.swatchesRow}>
                <span className={styles.swatchesLabel}>Sidebar Background Color</span>
                <div className={styles.colorSwatches}>
                  {SOLID_COLOR_PALETTES.sidebar.map((c, idx) => {
                    const isSelected = pageStyles.sidebar.bgColor === c.value;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`${styles.colorCircle} ${isSelected ? styles.colorCircleActive : ''}`}
                        style={{ backgroundColor: c.value }}
                        onClick={() => updateSidebarStyle({ bgColor: c.value })}
                        title={c.label}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-sky-400" />}
                      </button>
                    );
                  })}
                </div>
                <div className={styles.customColorRow}>
                  <input
                    type="color"
                    value={pageStyles.sidebar.bgColor.startsWith('#') ? pageStyles.sidebar.bgColor : '#030712'}
                    onChange={(e) => updateSidebarStyle({ bgColor: e.target.value })}
                    className={styles.customColorInput}
                    title="Custom Color"
                  />
                  <span className={styles.customColorText}>Custom: {pageStyles.sidebar.bgColor}</span>
                </div>
              </div>
            )}
          </section>

          {/* Sections & Dashboard Cards Color Scheme */}
          <section className={styles.settingsCard} aria-label="Sections Settings">
            <div className={styles.cardHeader}>
              <span className={styles.cardTitle}>
                <Layers className={styles.cardIcon} />
                <span>Dashboard Sections & Cards</span>
              </span>
              <span className={styles.cardBadge}>Surfaces</span>
            </div>

            {/* Gradient Toggle */}
            <div className={styles.gradientToggleRow}>
              <span className={styles.toggleLabel}>
                <Brush className="w-4 h-4 text-sky-400" />
                <span>Enable Section Gradients</span>
              </span>
              <label className={styles.switch}>
                <input
                  type="checkbox"
                  checked={pageStyles.sections.isGradient}
                  onChange={(e) => updateSectionsStyle({ isGradient: e.target.checked })}
                />
                <span className={styles.slider} />
              </label>
            </div>

            {pageStyles.sections.isGradient ? (
              <div className={styles.swatchesRow}>
                <span className={styles.swatchesLabel}>Select Section Gradient</span>
                <div className={styles.gradientSwatches}>
                  {GRADIENT_OPTIONS.sections.map((g, idx) => {
                    const isSelected = pageStyles.sections.gradient === g.value;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`${styles.gradientPill} ${isSelected ? styles.gradientPillActive : ''}`}
                        style={{ background: g.value }}
                        onClick={() => updateSectionsStyle({ gradient: g.value })}
                        title={g.label}
                      >
                        {isSelected && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className={styles.swatchesRow}>
                <span className={styles.swatchesLabel}>Card Surface Color</span>
                <div className={styles.colorSwatches}>
                  {SOLID_COLOR_PALETTES.sections.map((c, idx) => {
                    const isSelected = pageStyles.sections.bgColor === c.value;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`${styles.colorCircle} ${isSelected ? styles.colorCircleActive : ''}`}
                        style={{ backgroundColor: c.value }}
                        onClick={() => updateSectionsStyle({ bgColor: c.value })}
                        title={c.label}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-sky-400" />}
                      </button>
                    );
                  })}
                </div>
                <div className={styles.customColorRow}>
                  <input
                    type="color"
                    value={pageStyles.sections.bgColor.startsWith('#') ? pageStyles.sections.bgColor : '#ffffff'}
                    onChange={(e) => updateSectionsStyle({ bgColor: e.target.value })}
                    className={styles.customColorInput}
                    title="Custom Color"
                  />
                  <span className={styles.customColorText}>Custom: {pageStyles.sections.bgColor}</span>
                </div>
              </div>
            )}
          </section>

          {/* Primary Accent & Highlight Colors */}
          <section className={styles.settingsCard} aria-label="Accent Settings">
            <div className={styles.cardHeader}>
              <span className={styles.cardTitle}>
                <Palette className={styles.cardIcon} />
                <span>Primary Accent & Highlight</span>
              </span>
              <span className={styles.cardBadge}>Active Indicators</span>
            </div>

            <div className={styles.swatchesRow}>
              <span className={styles.swatchesLabel}>Accent Color Palette</span>
              <div className={styles.colorSwatches}>
                {SOLID_COLOR_PALETTES.accents.map((c, idx) => {
                  const isSelected = pageStyles.accentColor === c.value;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`${styles.colorCircle} ${isSelected ? styles.colorCircleActive : ''}`}
                      style={{ backgroundColor: c.value }}
                      onClick={() => updateAccentColor(c.value)}
                      title={c.label}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
              <div className={styles.customColorRow}>
                <input
                  type="color"
                  value={pageStyles.accentColor.startsWith('#') ? pageStyles.accentColor : '#0284c7'}
                  onChange={(e) => updateAccentColor(e.target.value)}
                  className={styles.customColorInput}
                  title="Custom Color"
                />
                <span className={styles.customColorText}>Custom: {pageStyles.accentColor}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </ManagerLayoutShell>
  );
}
