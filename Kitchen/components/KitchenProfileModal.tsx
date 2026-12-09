'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  User,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Save,
  X,
  Clock,
  Phone,
  Mail,
  Briefcase,
  Sparkles,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';

export interface ManagerProfile {
  id?: number | string;
  name: string;
  role: string;
  employeeCode?: string;
  email?: string;
  phone?: string;
  department?: string;
  shiftTiming?: string;
  status?: string;
  password?: string;
  avatar?: string;
  isOnline?: boolean;
}

interface KitchenProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  manager: ManagerProfile;
  onUpdateManager: (updated: ManagerProfile) => void;
  onOpenKdsSettings?: () => void;
}

export default function KitchenProfileModal({
  isOpen,
  onClose,
  isDark,
  manager,
  onUpdateManager,
  onOpenKdsSettings,
}: KitchenProfileModalProps) {
  const [name, setName] = useState(manager.name || 'Asad');
  const [email, setEmail] = useState(manager.email || 'asad@gmail.com');
  const [phone, setPhone] = useState(manager.phone || '+92 300 2312122');
  const [department, setDepartment] = useState(manager.department || 'Kitchen & Operations');
  const [shiftTiming, setShiftTiming] = useState(
    manager.shiftTiming || 'Morning (09:00 AM - 05:00 PM)'
  );
  const [password, setPassword] = useState(manager.password || 'password123');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName(manager.name || 'Asad');
    setEmail(manager.email || 'asad@gmail.com');
    setPhone(manager.phone || '+92 300 2312122');
    setDepartment(manager.department || 'Kitchen & Operations');
    setShiftTiming(manager.shiftTiming || 'Morning (09:00 AM - 05:00 PM)');
    setPassword(manager.password || 'password123');
  }, [manager, isOpen]);

  if (!isOpen) return null;

  const handleCopyPassword = () => {
    if (password) {
      navigator.clipboard.writeText(password);
      setCopied(true);
      toast.success('Password copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getInitials = (n: string) => {
    const parts = (n || 'Store Manager').trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (n || 'SM').slice(0, 2).toUpperCase();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const updated: ManagerProfile = {
        ...manager,
        name,
        email,
        phone,
        department,
        shiftTiming,
        password: password.trim() ? password : manager.password,
      };

      // Save to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('manager_profile', JSON.stringify(updated));
        localStorage.setItem('pos_current_cashier', name);
        localStorage.setItem('pos_current_email', email);
        localStorage.setItem('pos_current_manager_data', JSON.stringify(updated));
      }

      onUpdateManager(updated);
      toast.success('Manager profile updated successfully');
      setTimeout(() => {
        setIsSaving(false);
        onClose();
      }, 400);
    } catch {
      setIsSaving(false);
      toast.error('Failed to update profile');
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border shadow-2xl ${
            isDark
              ? 'bg-[#111726] border-slate-800 text-slate-100'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          {/* Header */}
          <div
            className={`flex items-center justify-between px-6 py-4 border-b ${
              isDark ? 'border-slate-800/80 bg-slate-900/60' : 'border-slate-200/80 bg-slate-50/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black tracking-tight">Manager Profile</h3>
                  <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-500 border border-emerald-500/20">
                    <Sparkles className="h-3 w-3" /> Live Active
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Authenticated terminal session & shift credentials
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`flex h-8 w-8 items-center justify-center rounded-xl border transition cursor-pointer ${
                isDark
                  ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                  : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSave} className="p-6 space-y-5">
            {/* Hero Card */}
            <div
              className={`flex flex-col sm:flex-row items-center gap-4 rounded-2xl p-4 border ${
                isDark
                  ? 'bg-slate-900/70 border-slate-800'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl overflow-hidden shadow-md bg-gradient-to-tr from-amber-500 to-orange-600 text-white text-xl font-black">
                {manager.avatar ? (
                  <img
                    src={manager.avatar}
                    alt={manager.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(manager.name)
                )}
                <span className="absolute bottom-1 right-1 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
              </div>

              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h4 className="text-base font-black truncate">{manager.name}</h4>
                  <span className="rounded-lg bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-500 border border-orange-500/20">
                    {manager.role || 'Store Manager'}
                  </span>
                  <span className="rounded-lg bg-slate-500/10 px-2 py-0.5 text-xs font-mono font-bold text-slate-400 border border-slate-500/20">
                    {manager.employeeCode || 'EMP-PQ809'}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-amber-500" />
                    {department}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-emerald-500" />
                    {shiftTiming}
                  </span>
                </div>
              </div>
            </div>

            {/* Password / Credentials Card */}
            <div
              className={`rounded-2xl p-4 border space-y-2.5 ${
                isDark
                  ? 'bg-slate-900/50 border-slate-800'
                  : 'bg-slate-50/80 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                  <span>Terminal Access Password</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">Security Key</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2 pr-10 text-xs font-mono font-medium outline-hidden transition ${
                      isDark
                        ? 'border-slate-700 bg-slate-800 text-slate-100 focus:border-amber-500'
                        : 'border-slate-300 bg-white text-slate-900 focus:border-amber-500'
                    }`}
                    placeholder="Manager Password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPassword}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    copied
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                      : isDark
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
                      : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Editable Profile Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-amber-500" /> Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2 text-xs font-medium outline-hidden transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-100 focus:border-amber-500'
                      : 'border-slate-300 bg-white text-slate-900 focus:border-amber-500'
                  }`}
                  placeholder="Manager Name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-amber-500" /> Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2 text-xs font-medium outline-hidden transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-100 focus:border-amber-500'
                      : 'border-slate-300 bg-white text-slate-900 focus:border-amber-500'
                  }`}
                  placeholder="Email Address"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-amber-500" /> Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2 text-xs font-medium outline-hidden transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-100 focus:border-amber-500'
                      : 'border-slate-300 bg-white text-slate-900 focus:border-amber-500'
                  }`}
                  placeholder="Phone Number"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-500" /> Shift Schedule
                </label>
                <input
                  type="text"
                  value={shiftTiming}
                  onChange={(e) => setShiftTiming(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2 text-xs font-medium outline-hidden transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-100 focus:border-amber-500'
                      : 'border-slate-300 bg-white text-slate-900 focus:border-amber-500'
                  }`}
                  placeholder="e.g. Morning (09:00 AM - 05:00 PM)"
                />
              </div>
            </div>

            {/* Quick Link to KDS Audio/Display Settings */}
            {onOpenKdsSettings && (
              <div
                className={`flex items-center justify-between p-3.5 rounded-2xl border transition ${
                  isDark
                    ? 'border-slate-800 bg-slate-900/40 hover:bg-slate-900/80'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-orange-500" />
                  <div>
                    <div className="text-xs font-bold">KDS Display & Sound Settings</div>
                    <div className="text-[11px] text-slate-400">Configure ticket chime & screen layout</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenKdsSettings();
                  }}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 transition cursor-pointer"
                >
                  Configure
                </button>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-700/30">
              <button
                type="button"
                onClick={onClose}
                className={`rounded-xl border px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  isDark
                    ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300'
                    : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-orange-500/25 hover:from-amber-600 hover:to-orange-700 transition cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

