'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './EditDeliveryOrderModal.css';
import {
  Bike,
  X,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Order } from '@/lib/api';
import { DeliveryFormData } from '@/types/delivery';
import CustomerAddressForm from './CustomerAddressForm';
import RiderSelectDropdown from './RiderSelectDropdown';
import DeliveryFeeSummary from './DeliveryFeeSummary';
import { toast } from 'sonner';
import { mutate } from 'swr';
import { formatRs } from '@/lib/formatters';

interface EditDeliveryOrderModalProps {
  isOpen: boolean;
  order: Order | null;
  onClose: () => void;
  onOrderUpdated?: (updatedOrder: Order) => void;
}

export default function EditDeliveryOrderModal({
  isOpen,
  order,
  onClose,
  onOrderUpdated,
}: EditDeliveryOrderModalProps) {
  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Parse initial address/rider from order notes if older order format
  const parsedAddress =
    order?.delivery_address ||
    (order?.notes?.match(/Delivery to:\s*(.*?)(?:\.\s*Rider|$)/i)?.[1] || '');

  const parsedRiderName =
    order?.rider_name ||
    (order?.notes?.match(/Rider:\s*(.*?)(?:\.|$)/i)?.[1] || null);

  const initialPaymentMethod =
    order?.payment_method?.toUpperCase() === 'PREPAID'
      ? 'PREPAID'
      : order?.payment_method?.toUpperCase() === 'CARD' ||
        order?.payment_method?.toUpperCase() === 'CARD_ON_DELIVERY'
      ? 'CARD_ON_DELIVERY'
      : 'COD';

  const initialEstimatedMinutes =
    (order as any)?.estimated_minutes ||
    (order?.notes?.match(/Maps Est:\s*(\d+)m/i)?.[1]
      ? Number(order.notes.match(/Maps Est:\s*(\d+)m/i)![1])
      : 25);

  const [formData, setFormData] = useState<DeliveryFormData>({
    customerName: order?.customer_name || '',
    customerPhone: order?.customer_phone || '',
    deliveryAddress: parsedAddress,
    mapsLinkOrCoords: '',
    deliveryNotes: order?.delivery_notes || '',
    paymentMethod: initialPaymentMethod,
    selectedRiderId: order?.assigned_rider_id || null,
    selectedRiderName: parsedRiderName,
    deliveryFee: Number(order?.delivery_fee) || 150.0,
    estimatedMinutes: initialEstimatedMinutes,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Update form data whenever order prop changes
  useEffect(() => {
    if (order) {
      const addr =
        order.delivery_address ||
        (order.notes?.match(/Delivery to:\s*(.*?)(?:\.\s*Rider|$)/i)?.[1] || '');
      const rName =
        order.rider_name ||
        (order.notes?.match(/Rider:\s*(.*?)(?:\.|$)/i)?.[1] || null);
      const pMethod =
        order.payment_method?.toUpperCase() === 'PREPAID'
          ? 'PREPAID'
          : order.payment_method?.toUpperCase() === 'CARD' ||
            order.payment_method?.toUpperCase() === 'CARD_ON_DELIVERY'
          ? 'CARD_ON_DELIVERY'
          : 'COD';
      const estMin =
        (order as any)?.estimated_minutes ||
        (order?.notes?.match(/Maps Est:\s*(\d+)m/i)?.[1]
          ? Number(order.notes.match(/Maps Est:\s*(\d+)m/i)![1])
          : 25);

      setFormData({
        customerName: order.customer_name || '',
        customerPhone: order.customer_phone || '',
        deliveryAddress: addr,
        mapsLinkOrCoords: '',
        deliveryNotes: order.delivery_notes || '',
        paymentMethod: pMethod,
        selectedRiderId: order.assigned_rider_id || null,
        selectedRiderName: rName,
        deliveryFee: Number(order.delivery_fee) || 150.0,
        estimatedMinutes: estMin,
      });
      setErrorMessage(null);
    }
  }, [order]);

  // Lock body scroll and handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted || !order) return null;

  const handleFormChange = (updates: Partial<DeliveryFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };

  const handleSelectRider = (riderId: number | null, riderName: string | null) => {
    setFormData((prev) => ({
      ...prev,
      selectedRiderId: riderId,
      selectedRiderName: riderName,
    }));
  };

  const currentSubtotal = Number(order.subtotal) || 0;
  const itemsCount = (order.order_items || []).reduce(
    (sum, it) => sum + (it.quantity || 1),
    0
  );

  const handleSubmitUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.customerName.trim()) {
      toast.error('Please enter customer name');
      return;
    }

    if (!formData.customerPhone.trim()) {
      toast.error('Please enter customer phone number');
      return;
    }

    if (!formData.deliveryAddress.trim()) {
      toast.error('Please enter delivery drop address');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const effectiveFee =
      typeof formData.deliveryFee === 'number' ? formData.deliveryFee : 150.0;
    const formattedNotes = `Delivery to: ${formData.deliveryAddress.trim()}. Rider: ${
      formData.selectedRiderName || 'Unassigned Runs Pool'
    }. Maps Est: ${formData.estimatedMinutes || 25}m. ${formData.deliveryNotes?.trim() || ''}`;

    const updatePayload = {
      id: order.id,
      order_number: order.order_number,
      customer_name: formData.customerName.trim(),
      customer_phone: formData.customerPhone.trim(),
      delivery_address: formData.deliveryAddress.trim(),
      delivery_notes: formData.deliveryNotes?.trim() || '',
      delivery_fee: effectiveFee,
      payment_method: formData.paymentMethod,
      assigned_rider_id: formData.selectedRiderId || null,
      rider_name: formData.selectedRiderName || null,
      estimated_minutes: formData.estimatedMinutes || 25,
      notes: formattedNotes,
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update delivery order');
      }

      const responseData = await res.json();
      const updatedOrder: Order = {
        ...order,
        ...updatePayload,
      };

      toast.success(`Delivery Details Updated #${order.order_number}!`, {
        description: formData.selectedRiderName
          ? `Rider: ${formData.selectedRiderName} • Fee: ${formatRs(effectiveFee)}`
          : `Queued in Runs Pool • Fee: ${formatRs(effectiveFee)}`,
        icon: '🛵',
      });

      // Refresh cache
      await Promise.all([mutate('/orders'), mutate('/api/riders')]);

      if (onOrderUpdated) {
        onOrderUpdated(updatedOrder);
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update delivery order');
      toast.error(err.message || 'Update error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="edit-delivery-backdrop" onClick={onClose}>
      <div
        className="edit-delivery-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-delivery-title"
      >
        {/* Header */}
        <div className="edit-delivery-header">
          <div className="edit-delivery-header-info">
            <div className="edit-delivery-header-icon">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <div className="edit-delivery-title-row">
                <h3 id="edit-delivery-title" className="edit-delivery-title">
                  #{order.order_number}
                </h3>
                <span className="edit-delivery-status-badge">
                  <span className="edit-delivery-status-pulse" />
                  Ready to Dispatch
                </span>
              </div>
              <p className="edit-delivery-subtitle">
                <span>{order.customer_name || 'Walk-in Guest'}</span>
                <span>&bull;</span>
                <span>Delivery Drop</span>
                <span>&bull;</span>
                <span>Dispatch Runner</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="edit-delivery-close-btn"
            title="Close dialog (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmitUpdate} className="edit-delivery-form">
          <div className="edit-delivery-body">
            {errorMessage && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Section 1: Customer & Address Capture Form */}
            <CustomerAddressForm
              formData={formData}
              onChange={handleFormChange}
            />

            {/* Section 2: Live Rider Selection & Availability Dropdown */}
            <RiderSelectDropdown
              selectedRiderId={formData.selectedRiderId}
              selectedRiderName={formData.selectedRiderName}
              onSelectRider={handleSelectRider}
            />

            {/* Section 3: Delivery Fee & Order Total Summary */}
            <DeliveryFeeSummary
              subtotal={currentSubtotal}
              deliveryFee={formData.deliveryFee}
              onDeliveryFeeChange={(fee) =>
                setFormData((prev) => ({ ...prev, deliveryFee: fee }))
              }
              paymentMethod={formData.paymentMethod}
              selectedRiderName={formData.selectedRiderName}
              itemsCount={itemsCount}
            />
          </div>

          {/* Footer Actions */}
          <div className="edit-delivery-footer">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="edit-delivery-cancel-btn"
            >
              Close
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="edit-delivery-submit-btn"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Updates...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Update Delivery Details</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

