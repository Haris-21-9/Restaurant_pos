'use client';

import React, { useState, useEffect, useRef } from 'react';
import './CustomerAddressForm.css';
import {
  User,
  Phone,
  MapPin,
  Compass,
  FileText,
  Banknote,
  CreditCard,
  Smartphone,
  ExternalLink,
  Search,
  Clock,
} from 'lucide-react';
import {
  DeliveryFormData,
  DeliveryPaymentMethod,
  CustomerLookupRecord,
} from '@/types/delivery';
import CustomerLookupBadge from './CustomerLookupBadge';

interface CustomerAddressFormProps {
  formData: DeliveryFormData;
  onChange: (updated: Partial<DeliveryFormData>) => void;
  onCustomerLookupSuccess?: (customer: NonNullable<CustomerLookupRecord['customer']>) => void;
}

const QUICK_NOTES = [
  "Ring bell, don't knock",
  'Gate code #4092',
  'Leave at reception / guard',
  'Call customer upon arrival',
  'Extra chili sauce in bag',
];

export default function CustomerAddressForm({
  formData,
  onChange,
  onCustomerLookupSuccess,
}: CustomerAddressFormProps) {
  const [lookupResult, setLookupResult] = useState<CustomerLookupRecord>({ found: false });
  const [isSearchingPhone, setIsSearchingPhone] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Phone lookup effect
  useEffect(() => {
    const rawDigits = (formData.customerPhone || '').replace(/[^0-9]/g, '');
    if (rawDigits.length < 5) {
      setLookupResult({ found: false });
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        setIsSearchingPhone(true);
        const res = await fetch(`/api/customers/lookup?phone=${encodeURIComponent(rawDigits)}`);
        if (res.ok) {
          const data: CustomerLookupRecord = await res.json();
          setLookupResult(data);
        }
      } catch (err) {
        console.warn('Customer lookup error:', err);
      } finally {
        setIsSearchingPhone(false);
      }
    }, 350);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [formData.customerPhone]);

  const handleApplyReturningCustomer = (
    customer: NonNullable<CustomerLookupRecord['customer']>
  ) => {
    onChange({
      customerName: customer.name,
      deliveryAddress: customer.address || formData.deliveryAddress,
      mapsLinkOrCoords: customer.maps_link || formData.mapsLinkOrCoords,
      deliveryNotes: customer.notes || formData.deliveryNotes,
    });
    setLookupResult({ found: false });
    if (onCustomerLookupSuccess) {
      onCustomerLookupSuccess(customer);
    }
  };

  const handleAddQuickNote = (chip: string) => {
    const existing = formData.deliveryNotes?.trim() || '';
    if (existing.includes(chip)) return;
    const combined = existing ? `${existing} • ${chip}` : chip;
    onChange({ deliveryNotes: combined });
  };

  const handleOpenMapsPreview = () => {
    const target = formData.mapsLinkOrCoords || formData.deliveryAddress;
    if (!target) return;
    if (target.startsWith('http://') || target.startsWith('https://')) {
      window.open(target, '_blank');
    } else {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`, '_blank');
    }
  };

  return (
    <div className="customer-address-form">
      {/* Row 1: Name and Phone Number */}
      <div className="form-grid-row">
        <div className="form-field-group">
          <label className="form-field-label">
            <span>
              Customer Name <span className="form-field-label-required">*</span>
            </span>
          </label>
          <div className="form-input-wrapper">
            <User className="form-input-icon" />
            <input
              type="text"
              required
              value={formData.customerName}
              onChange={(e) => onChange({ customerName: e.target.value })}
              placeholder="e.g. Sarah Khan"
              className="form-input"
            />
          </div>
        </div>

        <div className="form-field-group">
          <label className="form-field-label">
            <span>
              Phone Number <span className="form-field-label-required">*</span>
            </span>
            {isSearchingPhone && (
              <span className="form-field-label-hint">Checking customer...</span>
            )}
          </label>
          <div className="form-input-wrapper">
            <Phone className="form-input-icon" />
            <input
              type="tel"
              required
              value={formData.customerPhone}
              onChange={(e) => onChange({ customerPhone: e.target.value })}
              placeholder="0300 1234567"
              className="form-input"
            />
          </div>
        </div>
      </div>

      {/* Auto-fill banner if returning customer detected */}
      <CustomerLookupBadge
        lookupData={lookupResult}
        onApply={handleApplyReturningCustomer}
      />

      {/* Row 2: Delivery Street Address */}
      <div className="form-field-group">
        <label className="form-field-label">
          <span>
            Delivery Drop Address <span className="form-field-label-required">*</span>
          </span>
          <span className="form-field-label-hint">House / Flat / Street / Area</span>
        </label>
        <div className="form-input-wrapper">
          <MapPin className="form-input-icon" />
          <input
            type="text"
            required
            value={formData.deliveryAddress}
            onChange={(e) => onChange({ deliveryAddress: e.target.value })}
            placeholder="e.g. House 42-B, Street 7, Sector F-8/2"
            className="form-input"
          />
        </div>
      </div>

      {/* Row 3: Google Maps Link or GPS Coordinates */}
      <div className="form-field-group">
        <label className="form-field-label">
          <span>Google Maps Link or GPS Coordinates</span>
          <span className="form-field-label-hint">e.g. 33.7182, 73.0416 or goo.gl/maps</span>
        </label>
        <div className="form-input-wrapper">
          <Compass className="form-input-icon" />
          <input
            type="text"
            value={formData.mapsLinkOrCoords || ''}
            onChange={(e) => onChange({ mapsLinkOrCoords: e.target.value })}
            placeholder="https://maps.app.goo.gl/... or 33.7182, 73.0416"
            className="form-input"
            style={{ paddingRight: '5.5rem' }}
          />
          {(formData.mapsLinkOrCoords || formData.deliveryAddress) && (
            <button
              type="button"
              onClick={handleOpenMapsPreview}
              className="form-action-addon-btn"
              title="Verify location on Google Maps"
            >
              <ExternalLink className="w-3 h-3 mr-1" />
              <span>Verify</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 3b: Estimated Transit Duration (Google Maps Average Time) */}
      <div className="form-field-group">
        <label className="form-field-label">
          <span>Estimated Transit Duration (Google Maps Average)</span>
          <span className="form-field-label-hint">Timer starts when rider picks up bag</span>
        </label>
        <div className="form-input-wrapper">
          <Clock className="form-input-icon" />
          <input
            type="number"
            min={5}
            max={120}
            value={formData.estimatedMinutes ?? 25}
            onChange={(e) => onChange({ estimatedMinutes: Math.max(5, Number(e.target.value) || 25) })}
            placeholder="25"
            className="form-input"
            style={{ paddingRight: '5.5rem' }}
          />
          <span className="form-action-addon-static">Mins Trip</span>
        </div>

        <div className="quick-chips-wrapper">
          {[
            { label: '15m (Nearby)', val: 15 },
            { label: '20m (Local)', val: 20 },
            { label: '25m (Maps Avg)', val: 25 },
            { label: '35m (Rush Hour)', val: 35 },
            { label: '45m (Extended)', val: 45 },
          ].map((pill) => (
            <button
              key={pill.val}
              type="button"
              onClick={() => onChange({ estimatedMinutes: pill.val })}
              className={`quick-note-chip ${
                (formData.estimatedMinutes ?? 25) === pill.val ? 'active-pill' : ''
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Row 4: Delivery Instructions & Notes */}
      <div className="form-field-group">
        <label className="form-field-label">
          <span>Delivery Instructions / Rider Notes</span>
          <span className="form-field-label-hint">Printed on kitchen ticket & rider dispatch</span>
        </label>
        <textarea
          rows={2}
          value={formData.deliveryNotes || ''}
          onChange={(e) => onChange({ deliveryNotes: e.target.value })}
          placeholder="e.g. Ring bell, don't knock, gate code #4092, call upon arrival..."
          className="form-textarea"
        />

        <div className="quick-chips-wrapper">
          {QUICK_NOTES.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleAddQuickNote(chip)}
              className="quick-note-chip"
            >
              + {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Row 5: Payment Method Selector */}
      <div className="form-field-group">
        <label className="form-field-label">
          <span>
            Payment Method <span className="form-field-label-required">*</span>
          </span>
          <span className="form-field-label-hint">Select settlement type</span>
        </label>

        <div className="payment-selector-grid">
          {/* COD */}
          <button
            type="button"
            onClick={() => onChange({ paymentMethod: 'COD' })}
            className={`payment-method-card ${formData.paymentMethod === 'COD' ? 'active' : ''}`}
          >
            {formData.paymentMethod === 'COD' && (
              <span className="payment-method-dot" />
            )}
            <div className="payment-method-icon-box">
              <Banknote className="payment-method-icon" />
            </div>
            <span className="payment-method-title">Cash on Delivery</span>
            <span className="payment-method-badge">COD &bull; Rider Collects</span>
          </button>

          {/* PREPAID */}
          <button
            type="button"
            onClick={() => onChange({ paymentMethod: 'PREPAID' })}
            className={`payment-method-card ${formData.paymentMethod === 'PREPAID' ? 'active' : ''}`}
          >
            {formData.paymentMethod === 'PREPAID' && (
              <span className="payment-method-dot" />
            )}
            <div className="payment-method-icon-box">
              <Smartphone className="payment-method-icon" />
            </div>
            <span className="payment-method-title">Prepaid</span>
            <span className="payment-method-badge">Paid Online / Terminal</span>
          </button>

          {/* CARD */}
          <button
            type="button"
            onClick={() => onChange({ paymentMethod: 'CARD_ON_DELIVERY' })}
            className={`payment-method-card ${formData.paymentMethod === 'CARD_ON_DELIVERY' ? 'active' : ''}`}
          >
            {formData.paymentMethod === 'CARD_ON_DELIVERY' && (
              <span className="payment-method-dot" />
            )}
            <div className="payment-method-icon-box">
              <CreditCard className="payment-method-icon" />
            </div>
            <span className="payment-method-title">Card</span>
            <span className="payment-method-badge">Mobile POS Swiper</span>
          </button>
        </div>
      </div>
    </div>
  );
}

