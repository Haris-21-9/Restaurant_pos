'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './DeliveryDispatchModal.css';
import {
  Bike,
  X,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  Radio,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { DeliveryFormData, DeliveryOrderPayload } from '@/types/delivery';
import CustomerAddressForm from './CustomerAddressForm';
import RiderSelectDropdown from './RiderSelectDropdown';
import DeliveryFeeSummary from './DeliveryFeeSummary';
import { toast } from 'sonner';
import { mutate } from 'swr';
import { formatRs } from '@/lib/formatters';

interface DeliveryDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderDispatched?: (order: any) => void;
}

export default function DeliveryDispatchModal({
  isOpen,
  onClose,
  onOrderDispatched,
}: DeliveryDispatchModalProps) {
  const {
    cart,
    subtotal,
    clearCart,
    cashierName,
    cashierId,
    activeOrderNumber,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    recordCashierOrder,
    playBeep,
    openReceiptModal,
    autoPrintReceiptOnCheckout,
    taxRate,
    tax,
    discountPercent,
  } = useCart();

  const [formData, setFormData] = useState<DeliveryFormData>({
    customerName: customerName || '',
    customerPhone: customerPhone || '',
    deliveryAddress: '',
    mapsLinkOrCoords: '',
    deliveryNotes: '',
    paymentMethod: 'COD',
    selectedRiderId: null,
    selectedRiderName: null,
    deliveryFee: 150.0,
    estimatedMinutes: 25,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  if (!isOpen || !mounted) return null;

  const handleFormChange = (updates: Partial<DeliveryFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
    if (updates.customerName !== undefined) {
      setCustomerName(updates.customerName);
    }
    if (updates.customerPhone !== undefined) {
      setCustomerPhone(updates.customerPhone);
    }
  };

  const handleSelectRider = (riderId: number | null, riderName: string | null) => {
    setFormData((prev) => ({
      ...prev,
      selectedRiderId: riderId,
      selectedRiderName: riderName,
    }));
  };

  const handleSubmitDispatch = async (e?: React.FormEvent, forceBroadcast = false) => {
    if (e) e.preventDefault();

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

    if (cart.length === 0) {
      toast.error('Cart is empty. Add food items before dispatching.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const generatedTicketId = `#ORD-${activeOrderNumber || Math.floor(1000 + Math.random() * 9000)}`;
    const effectiveDeliveryFee = typeof formData.deliveryFee === 'number' ? formData.deliveryFee : 150.0;
    const effectiveTotal = subtotal + effectiveDeliveryFee;

    const isPoolOrder = forceBroadcast || !formData.selectedRiderId;
    const targetDeliveryStatus = isPoolOrder ? 'OPEN_FOR_CLAIM' : 'ASSIGNED';
    const targetRiderId = isPoolOrder ? null : formData.selectedRiderId;
    const targetRiderName = isPoolOrder ? null : formData.selectedRiderName;

    const payload: any = {
      ticket_id: generatedTicketId,
      order_type: 'DELIVERY',
      cashier_id: cashierId ? Number(cashierId) : undefined,
      cashier_name: cashierName || 'Cashier',
      customer_name: formData.customerName.trim(),
      customer_phone: formData.customerPhone.trim(),
      delivery_address: formData.deliveryAddress.trim(),
      delivery_notes: formData.deliveryNotes?.trim() || undefined,
      items: cart.map((i) => ({
        product_id: i.product.id,
        name: i.product.name,
        quantity: i.quantity,
        unit_price: Number(i.product.price),
        notes: i.itemNotes,
      })),
      subtotal: subtotal,
      delivery_fee: effectiveDeliveryFee,
      total_amount: effectiveTotal,
      grand_total: effectiveTotal,
      payment_method: formData.paymentMethod,
      payment_status: formData.paymentMethod === 'PREPAID' ? 'PAID' : 'PENDING',
      kitchen_status: 'QUEUED',
      delivery_status: targetDeliveryStatus,
      status: targetDeliveryStatus,
      broadcast: isPoolOrder,
      assigned_rider_id: targetRiderId,
      rider_name: targetRiderName,
      estimated_minutes: formData.estimatedMinutes || 25,
    };

    try {
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('auth_token') || localStorage.getItem('token')
          : null;
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to dispatch delivery order');
      }

      const responseData = await res.json();
      const confirmedOrder = responseData.order || {
        ...payload,
        id: Date.now(),
        order_number: generatedTicketId.replace('#', ''),
        created_at: new Date().toISOString(),
      };

      // Play audio beep
      playBeep('checkout');

      // Record to cashier session logs
      recordCashierOrder({
        id: confirmedOrder.id,
        order_number: confirmedOrder.order_number || generatedTicketId,
        cashier_name: cashierName || 'Cashier',
        table_number: 'Delivery',
        customer_name: formData.customerName,
        customer_phone: formData.customerPhone,
        order_type: 'delivery',
        payment_method: formData.paymentMethod,
        subtotal: subtotal,
        discount: Math.round(subtotal * (discountPercent / 100)),
        tax: tax,
        grand_total: effectiveTotal,
        status: targetDeliveryStatus === 'OPEN_FOR_CLAIM' ? 'Pending Claim' : 'In Kitchen',
        created_at: new Date().toISOString(),
        items: cart.map((i) => ({
          product_id: i.product.id,
          name: i.product.name,
          quantity: i.quantity,
          price: Number(i.product.price),
          itemNotes: i.itemNotes,
        })),
        notes: `Delivery to: ${formData.deliveryAddress}. Rider: ${
          targetRiderName || 'Unassigned (Open Pool)'
        }. Maps Est: ${formData.estimatedMinutes || 25}m. ${formData.deliveryNotes || ''}`,
      });

      // Receipt data
      const receiptData = {
        orderNumber: confirmedOrder.order_number || generatedTicketId,
        dateTime: new Date().toISOString(),
        cashierName: cashierName || 'Cashier',
        orderType: 'Delivery Order',
        tableNumber: 'Delivery',
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        deliveryAddress: formData.deliveryAddress,
        riderName: targetRiderName || 'Open Claim Pool',
        items: cart.map((i) => ({
          id: i.product.id,
          name: i.product.name,
          quantity: i.quantity,
          price: Number(i.product.price),
          totalPrice: Number(i.product.price) * i.quantity,
          notes: i.itemNotes,
        })),
        totalItems: cart.reduce((sum, it) => sum + it.quantity, 0),
        subtotal: subtotal,
        deliveryFee: effectiveDeliveryFee,
        taxRate: taxRate,
        taxAmount: tax,
        discountPercent: discountPercent,
        discountAmount: (subtotal * discountPercent) / 100,
        grandTotal: effectiveTotal,
        paymentMethod: formData.paymentMethod,
        notes: formData.deliveryNotes,
      };

      toast.success(`Delivery Order #${confirmedOrder.order_number || generatedTicketId} Dispatched!`, {
        description: targetRiderName
          ? `Assigned to ${targetRiderName} • Total: ${formatRs(effectiveTotal)}`
          : `Broadcasted to Open Claim Pool • Total: ${formatRs(effectiveTotal)}`,
        icon: '🛵',
        duration: 4000,
      });

      if (autoPrintReceiptOnCheckout) {
        openReceiptModal(receiptData, false);
      }

      // Revalidate orders and riders
      await Promise.all([mutate('/orders'), mutate('/api/riders'), mutate('/products')]);

      clearCart();
      if (onOrderDispatched) {
        onOrderDispatched(confirmedOrder);
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Dispatch error occurred');
      toast.error(err.message || 'Failed to dispatch order');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="delivery-modal-backdrop" onClick={onClose}>
      <div
        className="delivery-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delivery-modal-title"
      >
        {/* Header */}
        <div className="delivery-modal-header">
          <div className="delivery-modal-header-info">
            <div className="delivery-modal-header-icon">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <div className="delivery-modal-title-row">
                <h2 id="delivery-modal-title" className="delivery-modal-title">
                  Delivery Dispatch &amp; Personal Rider
                </h2>
                <span className="delivery-modal-status-badge">
                  <span className="delivery-modal-status-pulse" />
                  Ready to Dispatch
                </span>
              </div>
              <p className="delivery-modal-subtitle">
                <span>Capture drop location</span>
                <span>&bull;</span>
                <span>Allocate fleet rider</span>
                <span>&bull;</span>
                <span>Send ticket to kitchen</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="delivery-modal-close-btn"
            title="Close dialog (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmitDispatch} className="delivery-modal-form">
          <div className="delivery-modal-body">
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
              subtotal={subtotal}
              deliveryFee={formData.deliveryFee}
              onDeliveryFeeChange={(fee) => setFormData((prev) => ({ ...prev, deliveryFee: fee }))}
              paymentMethod={formData.paymentMethod}
              selectedRiderName={formData.selectedRiderName}
              itemsCount={cart.reduce((sum, it) => sum + it.quantity, 0)}
            />
          </div>

          {/* Modal Footer Actions */}
          <div className="delivery-modal-footer">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="delivery-modal-cancel-btn"
            >
              Close
            </button>

            {formData.selectedRiderId ? (
              <>
                <button
                  type="button"
                  onClick={() => handleSubmitDispatch(undefined, true)}
                  disabled={isSubmitting || cart.length === 0}
                  className="px-4 py-2.5 rounded-xl border border-sky-300 bg-sky-50 text-sky-800 text-xs font-semibold hover:bg-sky-100 dark:bg-sky-950/40 dark:border-sky-800 dark:text-sky-300 flex items-center gap-1.5 transition-colors"
                  title="Broadcast to all free riders without assigning"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Broadcast to Pool</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSubmitDispatch(undefined, false)}
                  disabled={isSubmitting || cart.length === 0}
                  className="delivery-modal-submit-btn"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Dispatching...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Dispatch to {formData.selectedRiderName} ({formatRs(subtotal + formData.deliveryFee)})</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmitDispatch(undefined, true)}
                disabled={isSubmitting || cart.length === 0}
                className="delivery-modal-submit-btn"
                style={{ background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Broadcasting to Available Pool...</span>
                  </>
                ) : (
                  <>
                    <Radio className="w-4 h-4 animate-pulse" />
                    <span>Broadcast to Available Pool ({formatRs(subtotal + formData.deliveryFee)})</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

