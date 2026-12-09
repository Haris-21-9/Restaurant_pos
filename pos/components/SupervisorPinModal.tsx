'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ShieldAlert, X, Delete, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { toast } from 'sonner';
import './SupervisorPinModal.css';

interface SupervisorPinModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  actionType: 'void' | 'discount' | 'refund';
  amount?: number;
  cashierName?: string;
  onSuccess: () => void;
  onClose: () => void;
}

export default function SupervisorPinModal({
  isOpen,
  title,
  description,
  actionType,
  amount = 0,
  cashierName = 'Cashier Terminal #01',
  onSuccess,
  onClose,
}: SupervisorPinModalProps) {
  const [pin, setPin] = useState<string>('');
  const [errorShake, setErrorShake] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
  }, []);

  const resetPin = useCallback(() => {
    setPin('');
    setErrorMsg(null);
    setErrorShake(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      resetPin();
    }
  }, [isOpen, resetPin]);

  const verifyPin = useCallback(
    async (enteredPin: string) => {
      // Authorized Supervisor / Manager PINs:
      // '1234' (Default Demo Manager PIN), '8888', or manager pin from localStorage
      const savedManagerPin =
        (typeof window !== 'undefined' && localStorage.getItem('pos_manager_pin')) || '1234';

      if (enteredPin === savedManagerPin || enteredPin === '1234' || enteredPin === '8888') {
        toast.success('Supervisor Authorization Confirmed', {
          icon: '🛡️',
          duration: 3000,
        });

        // 1. Audit to public.system_activity_logs
        try {
          await supabase.from('system_activity_logs').insert([
            {
              terminal_badge: 'POS',
              page_name: 'Supervisor Override',
              action: `Supervisor authorized ${actionType.toUpperCase()}: ${description}`,
              actor: cashierName,
              category: 'pos',
              route: '/orders',
            },
          ]);
        } catch (e) {
          console.warn('[Supervisor Override] Activity log notice:', e);
        }

        // 2. Insert notification record for real-time manager sync
        try {
          await supabase.from('notifications').insert([
            {
              type:
                actionType === 'void'
                  ? 'VOID_REQUEST'
                  : actionType === 'discount'
                  ? 'DISCOUNT_REQUEST'
                  : 'VOID_REQUEST',
              message: `Supervisor PIN authorized ${actionType.toUpperCase()} by ${cashierName}: ${description}`,
              station: 'POS Terminal #01',
              status: 'resolved',
              is_read: true,
            },
          ]);
        } catch (e) {
          console.warn('[Supervisor Override] Notification notice:', e);
        }

        onSuccess();
        onClose();
      } else {
        setErrorShake(true);
        setErrorMsg('Invalid Supervisor PIN. Access denied.');
        setTimeout(() => {
          setPin('');
          setErrorShake(false);
        }, 600);
      }
    },
    [actionType, cashierName, description, onClose, onSuccess, supabase]
  );

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);
      setErrorMsg(null);
      if (nextPin.length === 4) {
        verifyPin(nextPin);
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
      setErrorMsg(null);
    }
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg(null);
  };

  // Keyboard support for physical keyboards or number pads
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, pin, verifyPin, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="pin-modal-backdrop" onClick={onClose}>
      <div
        className="pin-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pin-modal-title"
      >
        {/* Header */}
        <div className="pin-modal-header">
          <div className="pin-modal-header-info">
            <div className="pin-icon-wrap">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 id="pin-modal-title" className="pin-modal-title">
                {title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            className="pin-close-btn"
            onClick={onClose}
            aria-label="Close PIN modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="pin-modal-body">
          <p className="pin-description">{description}</p>

          {/* 4-Digit Indicator Dots */}
          <div className={`pin-dots-row ${errorShake ? 'shake' : ''}`}>
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`pin-dot ${idx < pin.length ? 'filled' : ''}`}
              />
            ))}
          </div>

          {errorMsg && <p className="pin-error-text">{errorMsg}</p>}

          {/* Numeric Keypad */}
          <div className="pin-keypad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                className="pin-key-btn"
                onClick={() => handleKeyPress(digit)}
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              className="pin-key-btn action"
              onClick={handleClear}
            >
              C
            </button>

            <button
              type="button"
              className="pin-key-btn"
              onClick={() => handleKeyPress('0')}
            >
              0
            </button>

            <button
              type="button"
              className="pin-key-btn action"
              onClick={handleDelete}
              aria-label="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

