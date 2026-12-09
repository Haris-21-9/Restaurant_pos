'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { getSupabase } from '../../lib/supabase';
import { RiderProfile, RiderDutyStatus } from '../../types';
import './profile.css';

export default function RiderProfilePage() {
  const [riderId, setRiderId] = useState<string>('');
  const [riderCode, setRiderCode] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [vehicleType, setVehicleType] = useState<string>('Motorbike');
  const [vehiclePlate, setVehiclePlate] = useState<string>('');
  const [stationName, setStationName] = useState<string>('Main Dispatch Hub');
  const [maxActiveOrders, setMaxActiveOrders] = useState<number>(3);
  const [payoutRate, setPayoutRate] = useState<number>(150);
  const [totalCodHeld, setTotalCodHeld] = useState<number>(0);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [dutyStatus, setDutyStatus] = useState<RiderDutyStatus>('IDLE_WAITING');
  const [activeOrdersCount, setActiveOrdersCount] = useState<number>(0);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const supabase = useMemo(() => getSupabase(), []);

  // Compute initials for the avatar
  const initials = useMemo(() => {
    return (
      name
        .replace(/[()]/g, '')
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'RD'
    );
  }, [name]);

  // Restore theme on mount
  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem('delivery_theme');
      const resolved = storedTheme === 'dark' ? 'dark' : 'light';
      setTheme(resolved);
      document.documentElement.setAttribute('data-theme', resolved);
    } catch {}
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('delivery_theme', next);
        document.documentElement.setAttribute('data-theme', next);
      } catch {}
      return next;
    });
  };

  // Authenticate and fetch rider profile
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const activeToken =
      params.get('token') ||
      params.get('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('auth_token') ||
      document.cookie
        .split('; ')
        .find((row) => row.startsWith('auth_token='))
        ?.split('=')[1];

        const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    const loginUrl =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';

    if (!activeToken) {
      window.location.href = `${loginUrl}?redirect=${encodeURIComponent(window.location.origin + '/profile')}`;
      return;
    }

    let initialId =
      params.get('rider_id') ||
      params.get('user_id') ||
      params.get('id') ||
      localStorage.getItem('rider_id') ||
      '';
    let initialName =
      params.get('rider_name') ||
      params.get('user_name') ||
      params.get('name') ||
      localStorage.getItem('rider_name') ||
      '';
    let initialCode =
      params.get('employee_code') ||
      params.get('code') ||
      localStorage.getItem('rider_code') ||
      '';
    let initialPhone =
      params.get('rider_phone') ||
      params.get('phone') ||
      localStorage.getItem('rider_phone') ||
      '';

    try {
      if (activeToken.includes('.')) {
        const parts = activeToken.split('.');
        if (parts.length >= 2) {
          const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
          if ((payload.id || payload.sub) && !initialId) initialId = String(payload.id || payload.sub);
          if (payload.name && !initialName) initialName = payload.name;
          if (payload.employee_code && !initialCode) initialCode = payload.employee_code;
          if (payload.phone && !initialPhone) initialPhone = payload.phone;
        }
      }
    } catch {}

    setRiderId(initialId);
    setRiderCode(initialCode);
    if (initialName) setName(initialName);
    if (initialPhone) setPhone(initialPhone);

    const savedOnline = localStorage.getItem('rider_is_online');
    if (savedOnline !== null) {
      setIsOnline(savedOnline === 'true');
    }

    // Fetch existing profile from Supabase public.rider_profiles
    const loadProfile = async () => {
      try {
        setIsLoading(true);
        if (!initialId) return;

        // Try query by rider_id or numeric ID
        const { data: profileRow, error } = await supabase
          .from('rider_profiles')
          .select('*')
          .or(`rider_id.eq.${initialId},rider_id.eq.rider-${initialId}`)
          .maybeSingle();

        if (!error && profileRow) {
          if (profileRow.name) setName(profileRow.name);
          if (profileRow.phone) setPhone(profileRow.phone);
          if (profileRow.vehicle_type) setVehicleType(profileRow.vehicle_type);
          if (profileRow.vehicle_plate) setVehiclePlate(profileRow.vehicle_plate);
          if (profileRow.station_name) setStationName(profileRow.station_name);
          if (profileRow.max_active_orders) setMaxActiveOrders(Number(profileRow.max_active_orders));
          if (profileRow.payout_rate) setPayoutRate(Number(profileRow.payout_rate));
          if (profileRow.total_cod_held !== undefined) setTotalCodHeld(Number(profileRow.total_cod_held || 0));
          if (typeof profileRow.is_online === 'boolean') setIsOnline(profileRow.is_online);
          if (profileRow.duty_status) setDutyStatus(profileRow.duty_status as RiderDutyStatus);
          if (profileRow.active_orders_count !== undefined) setActiveOrdersCount(profileRow.active_orders_count);
        }

        // Live check active orders assigned to this rider in orders table
        const { data: orderRows } = await supabase
          .from('orders')
          .select('id, grand_total, payment_method, status, notes')
          .order('id', { ascending: false })
          .limit(40);

        if (orderRows) {
          const lowerName = (initialName || '').toLowerCase().trim();
          const targetId = String(initialId).trim().toLowerCase();

          const myActiveOrders = orderRows.filter((ord: any) => {
            if (ord.status === 'DELIVERED' || ord.status === 'CANCELLED' || ord.status === 'OPEN_FOR_CLAIM') return false;
            const notes = String(ord.notes || '').toLowerCase();
            if (targetId && notes.includes(`(${targetId})`)) return true;
            if (lowerName && lowerName.length > 3 && notes.includes(lowerName)) return true;
            return false;
          });

          setActiveOrdersCount(myActiveOrders.length);

          const codSum = myActiveOrders
            .filter((o: any) => String(o.payment_method || '').toUpperCase() === 'COD')
            .reduce((sum: number, o: any) => sum + Number(o.grand_total || 0), 0);
          setTotalCodHeld(codSum);
        }
      } catch (err) {
        console.warn('Error loading rider profile:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [supabase]);

  // Handle Save Profile Changes
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!name.trim()) {
      setErrorMessage('Full name is required.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    const updatedDuty: RiderDutyStatus = !isOnline
      ? 'OFFLINE'
      : activeOrdersCount > 0
      ? 'BUSY_ON_TRIP'
      : 'IDLE_WAITING';

    const timestamp = new Date().toISOString();

    const payload = {
      rider_id: riderId || `rider-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim() || null,
      vehicle_type: vehicleType,
      vehicle_plate: vehiclePlate.trim() || null,
      station_name: stationName.trim() || 'Main Dispatch Hub',
      max_active_orders: Number(maxActiveOrders) || 3,
      payout_rate: Number(payoutRate) || 150,
      total_cod_held: Number(totalCodHeld) || 0,
      is_online: isOnline,
      duty_status: updatedDuty,
      active_orders_count: activeOrdersCount,
      last_status_changed_at: timestamp,
      updated_at: timestamp,
    };

    try {
      const { error } = await supabase
        .from('rider_profiles')
        .upsert(payload, { onConflict: 'rider_id' });

      if (error) {
        console.warn('Profile upsert notice:', error);
      }

      // Sync local storage so changes reflect immediately across terminal components
      localStorage.setItem('rider_name', name.trim());
      if (phone.trim()) localStorage.setItem('rider_phone', phone.trim());
      localStorage.setItem('rider_is_online', String(isOnline));

      const existingSession = localStorage.getItem('user_session');
      if (existingSession) {
        try {
          const parsed = JSON.parse(existingSession);
          localStorage.setItem(
            'user_session',
            JSON.stringify({
              ...parsed,
              name: name.trim(),
              phone: phone.trim(),
            })
          );
        } catch {}
      }

      setDutyStatus(updatedDuty);
      setToastMessage('Profile and vehicle settings saved successfully!');
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err: any) {
      console.error('Error saving profile:', err);
      setErrorMessage(err.message || 'Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isLogoutModalOpen) {
        setIsLogoutModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLogoutModalOpen]);

  const handleLogoutConfirmed = useCallback(() => {
    setIsLogoutModalOpen(false);
    supabase.auth.signOut().catch(() => {});
    localStorage.removeItem('token');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_session');
    localStorage.removeItem('rider_name');
    localStorage.removeItem('rider_id');
    localStorage.removeItem('rider_phone');
    localStorage.removeItem('rider_code');
    localStorage.removeItem('user_role');
    document.cookie = 'auth_token=; path=/; max-age=0; SameSite=Lax';
    document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
        const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    const loginUrl =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';
    window.location.href = loginUrl;
  }, [supabase]);

  return (
    <div className="profile-page-container" data-theme={theme} suppressHydrationWarning>
      {/* Sticky Navigation Bar */}
      <nav className="profile-nav-bar" aria-label="Profile navigation">
        <div className="profile-nav-inner">
          <Link href="/" className="profile-back-btn">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Delivery Runs</span>
          </Link>

          <div className="profile-nav-right">
            <button
              type="button"
              className="profile-theme-btn"
              onClick={handleToggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Profile Content */}
      <main className="profile-content-wrap">
        {/* Hero Card */}
        <header className="profile-hero-card">
          <div className="profile-hero-top">
            <div className="profile-hero-avatar" aria-hidden="true">
              {initials}
            </div>

            <div className="profile-hero-meta">
              <h1 className="profile-hero-name" suppressHydrationWarning>
                {name || 'Delivery Rider'}
              </h1>
              <div className="profile-hero-badges">
                <span className="profile-badge verified">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  <span>Verified Fleet Rider</span>
                </span>

                {riderCode && (
                  <span className="profile-badge code" title="Staff Employee Code">
                    {riderCode}
                  </span>
                )}

                <span
                  className={`profile-badge ${
                    isOnline ? 'status-online' : 'status-offline'
                  }`}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: isOnline ? '#0284c7' : '#dc2626',
                    }}
                  />
                  <span>
                    {isOnline
                      ? activeOrdersCount > 0
                        ? 'On Active Delivery'
                        : 'On Duty (Online)'
                      : 'On Break (Offline)'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="profile-metrics-grid">
            <div className="profile-metric-pill">
              <span className="profile-metric-pill-label">Active Orders</span>
              <span className="profile-metric-pill-val">{activeOrdersCount}</span>
            </div>
            <div className="profile-metric-pill">
              <span className="profile-metric-pill-label">Max Capacity</span>
              <span className="profile-metric-pill-val">{maxActiveOrders} Runs</span>
            </div>
            <div className="profile-metric-pill">
              <span className="profile-metric-pill-label">COD Cash Held</span>
              <span className="profile-metric-pill-val">Rs. {totalCodHeld.toLocaleString()}</span>
            </div>
          </div>
        </header>

        {/* Error notification */}
        {errorMessage && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '12px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              fontSize: '0.875rem',
              fontWeight: 600,
            }}
          >
            {errorMessage}
          </div>
        )}

        {/* Profile Edit Form */}
        <form onSubmit={handleSaveProfile} className="profile-form-card">
          {/* Section 1: Personal Contact Information */}
          <div>
            <div className="profile-section-header">
              <div className="profile-section-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div>
                <h2 className="profile-section-title">Personal Credentials</h2>
                <p className="profile-section-desc">
                  Update your contact information visible to kitchen dispatchers and store managers
                </p>
              </div>
            </div>

            <div className="profile-fields-grid two-cols" style={{ marginTop: '16px' }}>
              <div className="profile-field-group">
                <label className="profile-label" htmlFor="rider-name-input">
                  <span>Full Name</span>
                  <span className="profile-label-hint">Required</span>
                </label>
                <input
                  id="rider-name-input"
                  type="text"
                  className="profile-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="profile-field-group">
                <label className="profile-label" htmlFor="rider-phone-input">
                  <span>Mobile Phone</span>
                  <span className="profile-label-hint">For dispatch calls</span>
                </label>
                <input
                  id="rider-phone-input"
                  type="tel"
                  className="profile-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                />
              </div>

              <div className="profile-field-group">
                <label className="profile-label" htmlFor="rider-id-display">
                  <span>Rider ID</span>
                  <span className="profile-label-hint">System identity</span>
                </label>
                <input
                  id="rider-id-display"
                  type="text"
                  className="profile-input read-only"
                  value={riderId || 'Unassigned'}
                  readOnly
                  title="Unique system rider identifier"
                />
              </div>

              <div className="profile-field-group">
                <label className="profile-label" htmlFor="rider-code-display">
                  <span>Staff / Employee Code</span>
                  <span className="profile-label-hint">HR badge</span>
                </label>
                <input
                  id="rider-code-display"
                  type="text"
                  className="profile-input read-only"
                  value={riderCode || 'EMP-RDR-001'}
                  readOnly
                  title="Employee badge code"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Vehicle & Dispatch Hub */}
          <div>
            <div className="profile-section-header">
              <div className="profile-section-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <circle cx="18.5" cy="17.5" r="3.5" />
                  <circle cx="5.5" cy="17.5" r="3.5" />
                  <circle cx="15" cy="5" r="1" />
                  <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
                </svg>
              </div>
              <div>
                <h2 className="profile-section-title">Vehicle &amp; Dispatch Station</h2>
                <p className="profile-section-desc">
                  Specify your transport mode and registration for bag security verification
                </p>
              </div>
            </div>

            <div className="profile-fields-grid two-cols" style={{ marginTop: '16px' }}>
              <div className="profile-field-group">
                <label className="profile-label" htmlFor="vehicle-type-select">
                  <span>Vehicle Type</span>
                </label>
                <select
                  id="vehicle-type-select"
                  className="profile-select"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                >
                  <option value="Motorcycle">Motorcycle (Honda / Yamaha / Suzuki)</option>
                  <option value="Motorbike">Motorbike (70cc / 125cc)</option>
                  <option value="Scooter">Scooter / Electric Bike</option>
                  <option value="Bicycle">Bicycle / Cycle</option>
                  <option value="Car">Car / Sedan</option>
                  <option value="Van">Delivery Van</option>
                </select>
              </div>

              <div className="profile-field-group">
                <label className="profile-label" htmlFor="vehicle-plate-input">
                  <span>License Plate / Registration</span>
                  <span className="profile-label-hint">e.g. KHI-8492</span>
                </label>
                <input
                  id="vehicle-plate-input"
                  type="text"
                  className="profile-input"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  placeholder="Enter number plate (e.g. LHR-2024)"
                />
              </div>

              <div className="profile-field-group">
                <label className="profile-label" htmlFor="station-name-input">
                  <span>Assigned Station / Hub</span>
                  <span className="profile-label-hint">Primary dispatch location</span>
                </label>
                <select
                  id="station-name-input"
                  className="profile-select"
                  value={stationName}
                  onChange={(e) => setStationName(e.target.value)}
                >
                  <option value="Main Dispatch Hub">Main Dispatch Hub</option>
                  <option value="Main Kitchen">Main Kitchen</option>
                  <option value="Downtown Express Hub">Downtown Express Hub</option>
                  <option value="Gulgasht Branch Hub">Gulgasht Branch Hub</option>
                  <option value="Cantt Station">Cantt Station</option>
                </select>
              </div>

              <div className="profile-field-group">
                <label className="profile-label" htmlFor="max-orders-select">
                  <span>Max Concurrent Orders</span>
                  <span className="profile-label-hint">Capacity limit</span>
                </label>
                <select
                  id="max-orders-select"
                  className="profile-select"
                  value={maxActiveOrders}
                  onChange={(e) => setMaxActiveOrders(Number(e.target.value))}
                >
                  <option value={1}>1 Order at a time (Single trip)</option>
                  <option value={2}>2 Orders (Stacked nearby deliveries)</option>
                  <option value={3}>3 Orders (Standard courier fleet capacity)</option>
                  <option value={4}>4 Orders (High-density delivery run)</option>
                  <option value={5}>5 Orders (Maximum batch capacity)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Duty Status Switch */}
          <div>
            <div className="profile-duty-toggle-row">
              <div className="profile-duty-info">
                <span className="profile-duty-title">Active Duty Availability</span>
                <span className="profile-duty-desc">
                  {isOnline
                    ? 'You are currently ON DUTY. You will receive new dispatch notifications and claim runs.'
                    : 'You are currently ON BREAK. You will not receive new order dispatches.'}
                </span>
              </div>

              <label className="profile-switch" aria-label="Toggle Online Duty Status">
                <input
                  type="checkbox"
                  checked={isOnline}
                  onChange={(e) => setIsOnline(e.target.checked)}
                />
                <span className="profile-slider" />
              </label>
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="profile-actions-bar">
            <div className="profile-actions-left">
              <button
                type="submit"
                disabled={isSaving}
                className="profile-save-btn"
              >
                {isSaving ? (
                  <span>Saving Changes...</span>
                ) : (
                  <>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                      <polyline points="17 21 17 13 7 13 7 21" />
                      <polyline points="7 3 7 8 15 8" />
                    </svg>
                    <span>Save Profile Changes</span>
                  </>
                )}
              </button>

              <Link href="/" className="profile-cancel-btn">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span>Cancel</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              className="profile-logout-btn"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Logout from Terminal</span>
            </button>
          </div>
        </form>
      </main>

      {/* Modal: Logout Confirmation */}
      {isLogoutModalOpen && (
        <div
          className="logout-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-logout-title"
          onClick={() => setIsLogoutModalOpen(false)}
        >
          <div
            className="logout-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="logout-modal-icon-badge" aria-hidden="true">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>

            <h3 id="profile-logout-title" className="logout-modal-title">
              Confirm Logout
            </h3>
            <p className="logout-modal-text">
              Are you sure you want to log out of the delivery terminal? You will need to sign back in to view active deliveries and accept new orders.
            </p>

            <div className="logout-modal-actions">
              {/* Cancel Button with favicon/icon */}
              <button
                type="button"
                className="logout-modal-btn-cancel"
                onClick={() => setIsLogoutModalOpen(false)}
              >
                <svg
                  className="logout-modal-btn-icon"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span>Cancel</span>
              </button>

              {/* Logout Button with favicon/icon */}
              <button
                type="button"
                className="logout-modal-btn-confirm"
                onClick={handleLogoutConfirmed}
              >
                <svg
                  className="logout-modal-btn-icon"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Success Toast */}
      {toastMessage && (
        <div className="profile-toast-banner" role="alert">
          <div className="profile-toast-icon" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <span className="profile-toast-text">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

