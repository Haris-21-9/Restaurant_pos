'use client';

/* eslint-disable @next/next/no-img-element */
import React, { useState, useRef, useEffect } from 'react';
import { useBranding } from '@/hooks/useBranding';
import { jwtDecode } from 'jwt-decode';
import { resolveTerminalUrl } from '@/lib/terminalUrls';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ChefHat,
  ShieldCheck,
} from 'lucide-react';

export interface DecodedTokenPayload {
  sub: string;
  name: string;
  admin?: boolean;
  role?: 'admin' | 'manager' | 'cashier' | 'kitchen' | string;
  can_access_kitchen?: boolean;
  allowed_terminals?: string[];
  iat?: number;
  [key: string]: unknown;
}

export const LoginForm: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberTerminal, setRememberTerminal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notifyMessage, setNotifyMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    show: boolean;
    title: string;
    payload: DecodedTokenPayload;
  } | null>(null);

  const notifyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const showNotification = (msg: string) => {
    if (notifyTimerRef.current) {
      clearTimeout(notifyTimerRef.current);
    }
    setNotifyMessage(msg);
    notifyTimerRef.current = setTimeout(() => {
      setNotifyMessage(null);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current) {
        clearTimeout(notifyTimerRef.current);
      }
    };
  }, []);

  // Retrieve dynamic white-label branding from Laravel API via useBranding hook
  const { settings } = useBranding();
  const loginBrandName =
    (settings?.login_brand_name as string)?.trim() ||
    (settings?.app_name as string)?.trim() ||
    (settings?.restaurant_name as string)?.trim() ||
    'Login';

  const processSuccessfulToken = (token: string, userNameFallback?: string, userRoleFallback?: string) => {
    let decoded: DecodedTokenPayload = {
      sub: 'demo-staff',
      name: userNameFallback || username || 'Staff Member',
      role: userRoleFallback || (username === 'admin' ? 'admin' : username === 'kitchen' ? 'kitchen' : username === 'manager' ? 'manager' : 'cashier'),
    };

    try {
      decoded = jwtDecode<DecodedTokenPayload>(token);
    } catch {
      // Use fallback payload
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
      localStorage.setItem('auth_token', token);
      localStorage.setItem('pos_current_cashier', decoded.name);
      localStorage.setItem('pos_current_role', String(decoded.role || 'cashier'));
      if (rememberTerminal) {
        localStorage.setItem('pos_remember_terminal', 'true');
        localStorage.setItem('pos_last_user', username);
      }
    }

    setToast({
      show: true,
      title: 'POS Terminal Authorized',
      payload: decoded,
    });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      showNotification('Please provide both username and password.');
      return;
    }

    setLoading(true);

    try {
      const loginController = new AbortController();
      const loginTimeout = setTimeout(() => loginController.abort(), 8000);

      const response = await fetch('/api/login', {
        method: 'POST',
        signal: loginController.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: username.trim(),
          username: username.trim(),
          password,
        }),
      });
      clearTimeout(loginTimeout);

      const data = await response.json();

      if (!response.ok) {
        const errorDetail =
          data.error ||
          data.message ||
          (data.errors ? Object.values(data.errors).flat().join(', ') : null) ||
          `Server responded with ${response.status}`;
        throw new Error(errorDetail);
      }

      const token = data.token || data.access_token || data.jwt || (typeof data === 'string' ? data : null);

      if (!token) {
        throw new Error('No authorization token received from server.');
      }

      const decoded = jwtDecode<DecodedTokenPayload & Record<string, unknown>>(token);
      const userObj = (data.user || {}) as Record<string, unknown>;
      const userRole = String(data.role || userObj.role || decoded.role || '').toLowerCase().trim();
      const rawUserRole = userRole;
      const originalRole = String(userObj.original_role || userObj.role || decoded.original_role || decoded.role || '');
      const userDept = String(userObj.department || decoded.department || '').toLowerCase().trim();
      const userName = encodeURIComponent(String(userObj.name || decoded.name || 'Staff Member'));
      const userIdentifier = userObj.id || decoded.sub || decoded.id;
      const lowerUsername = username.toLowerCase().trim();
      const userEmail = String(userObj.email || decoded.email || '').toLowerCase().trim();
      const userCode = String(userObj.employee_code || decoded.employee_code || '').toLowerCase().trim();

      // Rule: Any kitchen/chef/culinary/KDS employee opens Kitchen Terminal
      const isKitchenEmployee =
        data.role === 'kitchen' ||
        rawUserRole === 'kitchen' ||
        rawUserRole.includes('kitchen') ||
        rawUserRole.includes('supervisor') ||
        rawUserRole.includes('chef') ||
        rawUserRole.includes('cook') ||
        rawUserRole.includes('culinary') ||
        rawUserRole.includes('pantry') ||
        rawUserRole.includes('prep') ||
        rawUserRole.includes('tandoor') ||
        rawUserRole.includes('bbq') ||
        rawUserRole.includes('kds') ||
        userDept.includes('kitchen') ||
        userDept.includes('culinary') ||
        lowerUsername.includes('@kds') ||
        lowerUsername.includes('@kitchen') ||
        userEmail.includes('@kds') ||
        userEmail.includes('@kitchen');

      const effectiveRole =
        originalRole ||
        (rawUserRole.includes('supervisor')
          ? 'Kitchen Supervisor'
          : isKitchenEmployee
          ? 'Kitchen Staff'
          : userRole);

      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', token);
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(data.user || {}));
        localStorage.setItem('pos_current_cashier', String(userObj.name || decoded.name || 'Staff Member'));
        localStorage.setItem('pos_current_role', effectiveRole);
        localStorage.setItem('pos_current_email', String(userObj.email || decoded.email || 'staff@restaurant.pos'));
        localStorage.setItem('pos_current_code', String(userObj.employee_code || decoded.employee_code || 'EMP-KDS-001'));
        localStorage.setItem(
          'manager_profile',
          JSON.stringify({
            name: userObj.name || decoded.name || 'Staff Member',
            role: effectiveRole,
            email: userObj.email || decoded.email || 'staff@restaurant.pos',
            employeeCode: userObj.employee_code || decoded.employee_code || 'EMP-001',
            avatar: userObj.avatar || decoded.avatar || '',
            phone: userObj.phone || '',
            department: userObj.department || 'Operations',
            shiftTiming: userObj.shift_timing || 'Standard Shift',
            status: 'Active',
            isOnline: true,
          })
        );
        document.cookie = `auth_token=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Lax`;
      }

      // STEP 3: Authenticated shift clock-in on login before redirecting
      // Run clock-in proxy asynchronously with a non-blocking timeout
      const sendClockIn = async () => {
        try {
          const clockController = new AbortController();
          const clockTimeout = setTimeout(() => clockController.abort(), 2500);

          await fetch('/api/shifts/clock-in', {
            method: 'POST',
            signal: clockController.signal,
            keepalive: true,
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              user_id: userIdentifier,
              employee_id: userIdentifier,
              role: userRole,
              email: userObj.email || decoded.email,
              name: userObj.name || decoded.name,
            }),
          }).finally(() => clearTimeout(clockTimeout));
        } catch (clockErr: unknown) {
          const clockErrObj = clockErr as { name?: string; message?: string } | undefined;
          if (clockErrObj?.name === 'AbortError' || clockErrObj?.message?.includes('aborted')) {
            // Silently ignore expected non-blocking abort upon page navigation
            return;
          }
          console.warn('[Shift Tracking] Clock-in notice:', clockErr);
        }
      };

      // Allow quick clock-in attempt (up to 300ms) without delaying user redirection
      await Promise.race([
        sendClockIn(),
        new Promise((resolve) => setTimeout(resolve, 300)),
      ]);
      const redirectTokenParam = `auth_token=${encodeURIComponent(token)}`;
      const redirectParam =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('redirect') : null;

      const adminUrl = resolveTerminalUrl(
        process.env.NEXT_PUBLIC_ADMIN_URL,
        'admin',
        'http://localhost:8080'
      );
      const posUrlFromRedirect =
        redirectParam && redirectParam.startsWith('https://') && redirectParam.includes('pos')
          ? redirectParam.replace(/\/+$/, '')
          : undefined;
      const posUrl =
        posUrlFromRedirect ||
        resolveTerminalUrl(
          process.env.NEXT_PUBLIC_POS_URL,
          'pos',
          'http://localhost:3000'
        );
      const kdsUrl = resolveTerminalUrl(
        process.env.NEXT_PUBLIC_KDS_URL,
        'kitchen',
        'http://localhost:3001'
      );
      const managerUrl = resolveTerminalUrl(
        process.env.NEXT_PUBLIC_MANAGER_URL,
        'manager',
        'http://localhost:3010'
      );
      const deliveryUrl = resolveTerminalUrl(
        process.env.NEXT_PUBLIC_DELIVERY_URL,
        'delivery',
        'http://localhost:3002'
      );

      const isDelivery =
        rawUserRole.includes('delivery') ||
        rawUserRole.includes('rider') ||
        rawUserRole.includes('driver') ||
        rawUserRole.includes('courier') ||
        userDept.includes('delivery') ||
        userDept.includes('fleet') ||
        userCode.includes('rdr') ||
        lowerUsername.includes('rider') ||
        lowerUsername.includes('delivery') ||
        userEmail.includes('rider') ||
        userEmail.includes('delivery') ||
        data.role === 'delivery' ||
        data.can_access_delivery === true;

      const isAdmin =
        (rawUserRole === 'admin' || rawUserRole.includes('admin') || decoded.admin === true) &&
        !isKitchenEmployee &&
        !isDelivery &&
        !rawUserRole.includes('cashier');
      const isCashier =
        (rawUserRole.includes('cashier') || rawUserRole.includes('pos') || rawUserRole.includes('billing')) &&
        !isKitchenEmployee &&
        !isDelivery;
      const isManager =
        !isKitchenEmployee && !isDelivery && (rawUserRole === 'manager' || rawUserRole.includes('manager'));

      const mgrEmail = encodeURIComponent(String(userObj.email || decoded.email || 'kitchen@restaurant.pos'));
      const mgrCode = encodeURIComponent(String(userObj.employee_code || decoded.employee_code || 'EMP-KDS-001'));

      const isFromKitchen = Boolean(redirectParam && (redirectParam.includes('3001') || redirectParam.includes('kitchen')));

      // 1. Kitchen Supervisor & All Kitchen Staff -> Strictly connected to Kitchen Terminal (KDS on Port 3001)
      if (isKitchenEmployee || isFromKitchen) {
        window.location.href = `${kdsUrl}/kitchen/kds?${redirectTokenParam}&user_name=${userName}&user_role=${encodeURIComponent(effectiveRole)}&user_email=${mgrEmail}&employee_code=${mgrCode}&source=login`;
        return;
      }

      // 2. Delivery Rider -> Strictly connected to Personal Rider Terminal (Port 3002)
      if (isDelivery) {
        const riderId = encodeURIComponent(String(userIdentifier || ''));
        const riderPhone = encodeURIComponent(String(userObj.phone || ''));
        const riderCode = encodeURIComponent(String(userObj.employee_code || decoded.employee_code || ''));
        window.location.href = `${deliveryUrl}/delivery/terminal?${redirectTokenParam}&user_id=${riderId}&rider_id=${riderId}&rider_name=${userName}&rider_phone=${riderPhone}&employee_code=${riderCode}&role=delivery&source=login`;
        return;
      }

      // 3. Store Manager -> Manager Operations Portal (Port 3010)
      if (isManager) {
        window.location.href = `${managerUrl}/manager/terminal?${redirectTokenParam}&user_name=${userName}&user_role=Manager&user_email=${mgrEmail}&employee_code=${mgrCode}&source=login`;
        return;
      }

      // 4. Cashier Terminal (POS)
      if (isCashier) {
        window.location.href = `${posUrl}/pos/terminal?${redirectTokenParam}&user_name=${userName}&user_role=Cashier`;
        return;
      }

      // 5. Admin Terminal (Admin Dashboard)
      if (isAdmin && !isCashier && !isManager && !isKitchenEmployee && !isDelivery) {
        const adminName = encodeURIComponent(String(decoded.name || userObj.name || 'System Admin'));
        const adminRole = encodeURIComponent('Super Admin');
        const adminEmail = encodeURIComponent(String(userObj.email || decoded.email || 'admin@admin.com'));
        const adminAvatar = encodeURIComponent(String(userObj.avatar || decoded.avatar || ''));
        window.location.href = `${adminUrl}/admin/dashboard?${redirectTokenParam}&user_name=${adminName}&user_role=${adminRole}&user_email=${adminEmail}&user_avatar=${adminAvatar}`;
        return;
      }

      // Default routing to POS
      window.location.href = `${posUrl}/pos/terminal?${redirectTokenParam}&user_name=${userName}&user_role=${encodeURIComponent(userRole || 'Cashier')}`;
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.message === 'Failed to fetch'
            ? 'Cannot connect to authentication service.'
            : err.message
          : 'Invalid credentials. Please try again.';
      setError(errorMessage);
      showNotification(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pos-card-wrapper">
      {/* Success Toast Notification */}
      {toast?.show && (
        <div
          style={{
            position: 'fixed',
            top: '1.5rem',
            right: '1.5rem',
            zIndex: 9999,
            maxWidth: '390px',
            width: 'calc(100% - 3rem)',
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #10b981',
            boxShadow: '0 24px 50px -10px rgba(0,0,0,0.22)',
            padding: '1.25rem',
            fontFamily: 'inherit',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #f1f5f9',
              paddingBottom: '0.75rem',
              marginBottom: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '9999px',
                  backgroundColor: '#ecfdf5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircle2 style={{ width: '18px', height: '18px', color: '#10b981' }} />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0f172a' }}>
                  {toast.title}
                </div>
                <div style={{ fontSize: '11px', color: '#10b981', fontWeight: 600 }}>
                  Ready to process restaurant orders
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              style={{
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '6px',
                padding: '4px 8px',
                cursor: 'pointer',
                fontSize: '12px',
                color: '#64748b',
              }}
            >
              ✕
            </button>
          </div>

          <div
            style={{
              fontSize: '12.5px',
              background: '#f8fafc',
              padding: '0.85rem',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#64748b' }}>Staff Member:</span>
              <strong style={{ color: '#0f172a' }}>{toast.payload.name}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#64748b' }}>Access Role:</span>
              <span
                style={{
                  color: '#FF5500',
                  textTransform: 'uppercase',
                  fontWeight: 800,
                  fontSize: '11px',
                  backgroundColor: '#fff7ed',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  border: '1px solid #ffedd5',
                }}
              >
                {String(toast.payload.role || 'CASHIER')}
              </span>
            </div>
          </div>

          <div style={{ marginTop: '0.85rem' }}>
            {toast.payload.role === 'manager' || String(toast.payload.role || '').toLowerCase().includes('manager') ? (
              <a
                href={`${process.env.NEXT_PUBLIC_MANAGER_URL || 'http://localhost:3010'}/manager/terminal?token=${encodeURIComponent((typeof window !== 'undefined' ? localStorage.getItem('token') : null) || '')}&user_name=${encodeURIComponent(toast.payload.name || '')}&user_role=Manager`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  width: '100%',
                  padding: '9px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#E11D48',
                  color: '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 4px 12px rgba(225, 29, 72, 0.35)',
                }}
              >
                <ShieldCheck style={{ width: '14px', height: '14px' }} />
                <span>Open Manager Terminal</span>
                <ExternalLink style={{ width: '13px', height: '13px' }} />
              </a>
            ) : toast.payload.role === 'kitchen' || String(toast.payload.role || '').toLowerCase().includes('kitchen') ? (
              <a
                href={`${process.env.NEXT_PUBLIC_KDS_URL || 'http://localhost:3001'}/?token=${encodeURIComponent((typeof window !== 'undefined' ? localStorage.getItem('token') : null) || '')}&user_name=${encodeURIComponent(toast.payload.name || '')}&user_role=Kitchen`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  width: '100%',
                  padding: '9px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#FF5500',
                  color: '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 4px 12px rgba(255, 85, 0, 0.35)',
                }}
              >
                <ChefHat style={{ width: '14px', height: '14px' }} />
                <span>Open Kitchen Terminal (KDS)</span>
                <ExternalLink style={{ width: '13px', height: '13px' }} />
              </a>
            ) : (
              <a
                href="http://localhost:3000"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  width: '100%',
                  padding: '9px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#FF5500',
                  color: '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 4px 12px rgba(255, 85, 0, 0.35)',
                }}
              >
                <span>Open POS Register</span>
                <ExternalLink style={{ width: '13px', height: '13px' }} />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Top-Right Single-Line Notification (Auto-dismisses in 3 seconds) */}
      {notifyMessage && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            top: '1.5rem',
            right: '1.5rem',
            zIndex: 9999,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.65rem',
            backgroundColor: '#ffffff',
            color: '#991b1b',
            border: '1px solid #fecaca',
            borderRadius: '9999px',
            padding: '0.65rem 1.15rem',
            boxShadow: '0 10px 25px -4px rgba(220, 38, 38, 0.18), 0 4px 10px -2px rgba(0, 0, 0, 0.06)',
            fontSize: '13px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            lineHeight: 1,
            pointerEvents: 'none',
          }}
        >
          <AlertCircle style={{ width: '16px', height: '16px', color: '#dc2626', flexShrink: 0 }} />
          <span>{notifyMessage}</span>
        </div>
      )}

      {/* Main Crisp White Login Card */}
      <div className="pos-card">
        {/* Brand Logo at top */}
        <div className="pos-logo-container">
          <div className="pos-logo-wrapper">
            <img
              src={settings?.app_logo || '/logo.svg'}
              alt={`${loginBrandName} Logo`}
              className="pos-logo-img"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.endsWith('/logo.svg')) {
                  target.src = '/logo.svg';
                }
              }}
            />
          </div>
        </div>

        {/* Heading */}
        <h1 className="pos-title">
          {loginBrandName}
        </h1>

        {/* Subtitle */}
        <p className="pos-subtitle">
          Welcome! Please enter your credentials to access your terminal and start your shift.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="pos-form">
          {/* Username Field */}
          <div className="pos-field">
            <label htmlFor="username" className="pos-label">
              <span>Username</span>

            </label>
            <div className="pos-input-wrapper">
              <div className="pos-input-icon">
                <User style={{ width: '16px', height: '16px', strokeWidth: 2 }} />
              </div>
              <input
                ref={usernameInputRef}
                id="username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                  if (notifyMessage) setNotifyMessage(null);
                }}
                placeholder="Enter staff username or ID"
                required
                autoComplete="username"
                className="pos-input-field"
              />
            </div>
          </div>

          {/* Password / Security PIN Field */}
          <div className="pos-field">
            <label htmlFor="password" className="pos-label">
              <span>Password</span>

            </label>
            <div className="pos-input-wrapper">
              <div className="pos-input-icon">
                <Lock style={{ width: '16px', height: '16px', strokeWidth: 2 }} />
              </div>
              <input
                ref={passwordInputRef}
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                  if (notifyMessage) setNotifyMessage(null);
                }}
                placeholder="Enter password or security PIN"
                required
                autoComplete="current-password"
                className="pos-input-field"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="pos-input-toggle"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff style={{ width: '16px', height: '16px' }} />
                ) : (
                  <Eye style={{ width: '16px', height: '16px' }} />
                )}
              </button>
            </div>
          </div>

          {/* Remember Me & Forgot Password Row */}
          <div className="pos-options-row">
            <label className="pos-remember-wrapper">
              <input
                type="checkbox"
                checked={rememberTerminal}
                onChange={(e) => setRememberTerminal(e.target.checked)}
                className="pos-remember-checkbox"
              />
              <span>Remember terminal</span>
            </label>

            <a
              href="#forgot-password"
              onClick={(e) => {
                e.preventDefault();
                alert('For PIN or password recovery, please contact your shift supervisor or system administrator.');
              }}
              className="pos-forgot-link"
            >
              Forgot password?
            </a>
          </div>

          {/* Submit Button: Explicitly has "Login" text with Arrow icon & spinner */}
          <button
            type="submit"
            disabled={loading}
            className="pos-submit-button"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin"
                  style={{ width: '16px', height: '16px', color: '#ffffff' }}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>Logging in...</span>
              </>
            ) : (
              <>
                <span>Login</span>

              </>
            )}
          </button>
        </form>


        {/* Footer: End user agreement */}
        <div className="pos-footer">
          <a
            href="#agreement"
            onClick={(e) => {
              e.preventDefault();
              alert('Restaurant POS End User License Agreement & Terms.');
            }}
            className="pos-footer-link"
          >
            End user agreement
          </a>
        </div>
      </div>
    </div>
  );
};
