'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import styles from './ManagerProfileModal.module.css';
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
  CheckCircle2,
  AlertCircle,
  Database,
  Sparkles,
} from 'lucide-react';

interface ManagerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ManagerProfileModal({ isOpen, onClose }: ManagerProfileModalProps) {
  const { manager, allManagers, updateManager, switchManager } = useAuth();

  const [phone, setPhone] = useState(manager.phone || '+92 300 2312122');
  const [email, setEmail] = useState(manager.email || 'asad@gmail.com');
  const [shiftTiming, setShiftTiming] = useState(
    manager.shiftTiming || 'Morning (09:00 AM - 05:00 PM)'
  );
  const [password, setPassword] = useState(manager.password || 'password123');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  // Keep form fields synchronized with active manager
  useEffect(() => {
    setPhone(manager.phone || '+92 300 2312122');
    setEmail(manager.email || 'asad@gmail.com');
    setShiftTiming(manager.shiftTiming || 'Morning (09:00 AM - 05:00 PM)');
    setPassword(manager.password || 'password123');
    setSaveStatus('idle');
  }, [manager]);

  if (!isOpen) return null;

  const handleCopyPassword = () => {
    if (password) {
      navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleManagerSelect = (code: string) => {
    const selected = allManagers.find((m) => m.employeeCode === code);
    if (selected) {
      switchManager(selected);
    }
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveStatus('idle');
    setErrorMessage('');

    try {
      const ok = await updateManager({
        phone,
        email,
        shiftTiming,
        password: password.trim() ? password : manager.password,
      });

      if (ok) {
        setSaveStatus('success');
        setTimeout(() => setSaveStatus('idle'), 4000);
      } else {
        setSaveStatus('error');
        setErrorMessage('Failed to update manager in backend API and Supabase database.');
      }
    } catch (err: any) {
      setSaveStatus('error');
      setErrorMessage(err.message || 'Error occurred while saving profile.');
    } finally {
      setIsSaving(false);
    }
  };

  // Compute initials for avatar (e.g. "Asad" -> "AS")
  const getInitials = (name: string) => {
    const parts = (name || 'Store Manager').trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (name || 'SM').slice(0, 2).toUpperCase();
  };

  return (
    <div
      className={styles.modalOverlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-profile-title"
    >
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.titleArea}>
            <div className={styles.headerIconBox}>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className={styles.modalTitle} id="manager-profile-title">
                Store Manager Profile
                <span className={styles.roleBadge}>
                  <Sparkles className="w-3 h-3 text-sky-400" /> Live Synced
                </span>
              </div>
              <div className={styles.modalSubtitle}>
                Synchronized with Admin Employee Management & Backend Database
              </div>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveChanges} className={styles.modalContent}>
          {/* Live Sync Status Banner */}
          <div className={styles.syncStatusBanner}>
            <div className={styles.syncStatusLeft}>
              <div className={styles.syncIndicator} />
              <div>
                <div className={styles.syncStatusText}>Connected to Supabase DB & Backend API</div>
                <div className={styles.syncStatusSub}>
                  Live updates enabled · Employee ID: {manager.id || 13}
                </div>
              </div>
            </div>
            <span className={styles.syncStatusTag}>Real-Time</span>
          </div>

          {/* Switch Manager Dropdown (if Admin has multiple managers) */}
          {allManagers.length > 1 && (
            <div className={styles.selectorRow}>
              <label className={styles.selectorLabel}>Switch Active Store Manager</label>
              <select
                className={styles.managerSelect}
                value={manager.employeeCode || ''}
                onChange={(e) => handleManagerSelect(e.target.value)}
              >
                {allManagers.map((m) => (
                  <option key={m.employeeCode || m.id} value={m.employeeCode}>
                    {m.name} ({m.role}) &bull; {m.employeeCode}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Profile Hero Card */}
          <div className={styles.profileHeroCard}>
            <div className={styles.avatarLarge}>
              {getInitials(manager.name)}
            </div>
            <div className={styles.heroDetails}>
              <div className={styles.heroNameRow}>
                <span className={styles.heroName}>{manager.name || 'Asad'}</span>
                <span className={styles.roleBadge}>{manager.role || 'Store Manager'}</span>
                <span className={styles.codeBadge}>{manager.employeeCode || 'EMP-PQ809'}</span>
              </div>
              <div className={styles.heroSubRow}>
                <span>
                  <Briefcase className="w-3.5 h-3.5 inline mr-1 text-sky-400" />
                  {manager.department || 'Front Desk'}
                </span>
                <span>
                  <Clock className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                  {manager.shiftTiming || 'Morning (09:00 AM - 05:00 PM)'}
                </span>
              </div>
            </div>
          </div>

          {/* Admin Assigned Password & Credentials Card */}
          <div className={styles.credentialsCard}>
            <div className={styles.credentialsHeader}>
              <div className={styles.credentialsTitle}>
                <KeyRound className="w-4 h-4" />
                <span>Admin Employee Credentials</span>
              </div>
              <span className={styles.credentialsTag}>Database & Terminal Key</span>
            </div>

            <div className={styles.passwordRow}>
              <div className={styles.passwordInputBox}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={styles.passwordInput}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Manager Access Password"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? 'Hide Password' : 'Show Password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="button"
                className={styles.copyBtn}
                onClick={handleCopyPassword}
                title="Copy Password"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <div className={styles.credentialsHint}>
              Assigned by Admin in Employee Management. Updating here saves directly to the database and backend.
            </div>
          </div>

          {/* Edit Form Grid */}
          <div className={styles.formGrid}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                <Phone className="w-3.5 h-3.5 text-sky-400" /> Contact Phone
              </label>
              <input
                type="text"
                className={styles.inputField}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 2312122"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                <Mail className="w-3.5 h-3.5 text-sky-400" /> Email Address
              </label>
              <input
                type="email"
                className={styles.inputField}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="asad@gmail.com"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                <Clock className="w-3.5 h-3.5 text-sky-400" /> Shift Schedule
              </label>
              <input
                type="text"
                className={styles.inputField}
                value={shiftTiming}
                onChange={(e) => setShiftTiming(e.target.value)}
                placeholder="Morning (09:00 AM - 05:00 PM)"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                <Briefcase className="w-3.5 h-3.5 text-sky-400" /> Assigned Department
              </label>
              <div className={styles.readOnlyField}>
                {manager.department || 'Front Desk'} (Managed by Admin)
              </div>
            </div>
          </div>

          {/* Success / Error Status Banners */}
          {saveStatus === 'success' && (
            <div className={styles.statusMessageSuccess}>
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>Manager profile and password successfully updated in database and backend API!</span>
            </div>
          )}

          {saveStatus === 'error' && (
            <div className={styles.statusMessageError}>
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={onClose}
              disabled={isSaving}
            >
              Close
            </button>
            <button
              type="submit"
              className={styles.primarySaveBtn}
              disabled={isSaving}
              id="btn-save-manager-profile"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving to Database...' : 'Save to Backend & Database'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
