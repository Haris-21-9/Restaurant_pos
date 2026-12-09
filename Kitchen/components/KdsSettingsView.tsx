'use client';

import React from 'react';
import {
  Settings,
  ArrowLeft,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  RefreshCw,
  Bell,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

interface KdsSettingsViewProps {
  isDark: boolean;
  toggleTheme: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  onTestSound: () => void;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  onBackToKds: () => void;
  onRefresh: () => void;
}

export default function KdsSettingsView({
  isDark,
  toggleTheme,
  soundEnabled,
  toggleSound,
  onTestSound,
  isFullscreen,
  toggleFullscreen,
  onBackToKds,
  onRefresh,
}: KdsSettingsViewProps) {
  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden select-none">
      {/* Top Header */}
      <div
        className={`flex items-center justify-between px-6 py-3.5 border-b shadow-xs ${
          isDark ? 'bg-[#111726] border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToKds}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              isDark
                ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Live KDS</span>
          </button>

          <div>
            <h2 className="text-base font-black tracking-tight leading-tight flex items-center gap-2">
              KDS Display & Alert Settings
            </h2>
            <p className="text-xs text-slate-400">
              Configure audio bells, visual theme, and pass preferences
            </p>
          </div>
        </div>
      </div>

      {/* Main Settings Canvas */}
      <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Sound & Audio Alerts Card */}
          <div
            className={`rounded-3xl border p-6 space-y-4 shadow-xs ${
              isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase font-mono">
                  Audio Bell & Ticket Chimes
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Plays dual harmonious chimes using Web Audio API on new incoming tickets
                </p>
              </div>

              <button
                type="button"
                onClick={toggleSound}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition ${
                  soundEnabled
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : isDark
                    ? 'bg-slate-800 text-slate-400 border border-slate-700'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>{soundEnabled ? 'Chime Enabled' : 'Muted'}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Audition Chime Tone:
              </span>
              <button
                type="button"
                onClick={() => {
                  onTestSound();
                  toast.success('Playing Kitchen Ticket Dual Bell Chime 🔔');
                }}
                className="rounded-xl border border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 px-3.5 py-1.5 text-xs font-bold text-orange-500 transition"
              >
                Play Test Chime
              </button>
            </div>
          </div>

          {/* Theme & Display Preferences Card */}
          <div
            className={`rounded-3xl border p-6 space-y-4 shadow-xs ${
              isDark ? 'border-slate-800 bg-[#111726]' : 'border-slate-200 bg-white'
            }`}
          >
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase font-mono">
              Appearance & Monitor View
            </h3>

            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Theme Palette
                </h4>
                <p className="text-[11px] text-slate-400">
                  Toggle high-contrast Dark Mode (OLED) or Light Room mode
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  isDark
                    ? 'border-slate-700 bg-slate-800 text-amber-300'
                    : 'border-slate-200 bg-white text-indigo-600 shadow-xs'
                }`}
              >
                {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
                <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Fullscreen KDS Wall Mount Mode
                </h4>
                <p className="text-[11px] text-slate-400">
                  Hides browser toolbars and maximizes ticket canvas for kitchen wall displays
                </p>
              </div>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
