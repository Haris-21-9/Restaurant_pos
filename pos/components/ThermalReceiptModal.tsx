'use client';

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Printer,
  X,
  Check,
  Copy,
  Download,
  Receipt as ReceiptIcon,
  Sparkles,
} from 'lucide-react';
import ThermalReceipt, {
  ReceiptData,
  ReceiptConfig,
  formatReceiptCurrency,
  formatReceiptDate,
} from './ThermalReceipt';
import { toast } from 'sonner';

interface ThermalReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ReceiptData | null;
  config?: Partial<ReceiptConfig>;
  currencySymbol?: string;
  autoPrint?: boolean;
}

export default function ThermalReceiptModal({
  isOpen,
  onClose,
  data,
  config = {},
  currencySymbol = 'Rp ',
  autoPrint = false,
}: ThermalReceiptModalProps) {
  const receiptRef = useRef<HTMLDivElement>(null);

  // Auto-print trigger if specified
  useEffect(() => {
    if (isOpen && data && autoPrint) {
      const timer = setTimeout(() => {
        handlePrint();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isOpen, data, autoPrint]);

  // Handle ESC to close and Ctrl+P to print
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleCopyText = () => {
    if (!data) return;

    const lines: string[] = [];
    lines.push(config.restaurantName || 'The Kalasan');
    lines.push(config.branchName || 'Cabang Ambarukmo Yogyakarta');
    lines.push('--------------------------------------');
    lines.push(`No. Order: ${data.orderNumber}`);
    lines.push(`Tanggal:   ${formatReceiptDate(data.dateTime)}`);
    lines.push(`Kasir:     ${data.cashierName || 'Kasir 1'}`);
    lines.push(`Tipe:      ${data.orderType || data.tableNumber || 'Dine In'}`);
    lines.push('--------------------------------------');
    data.items.forEach((item) => {
      lines.push(`${item.name}`);
      lines.push(
        `  ${item.quantity} x ${formatReceiptCurrency(item.price, currencySymbol)} = ${formatReceiptCurrency(
          (item.totalPrice ?? item.price * item.quantity),
          currencySymbol
        )}`
      );
    });
    lines.push('--------------------------------------');
    lines.push(
      `Subtotal:    ${formatReceiptCurrency(data.subtotal || data.grandTotal, currencySymbol)}`
    );
    if (data.taxAmount > 0) {
      lines.push(
        `Tax:         ${formatReceiptCurrency(data.taxAmount, currencySymbol)}`
      );
    }
    if (data.discountAmount && data.discountAmount > 0) {
      lines.push(
        `Discount:   -${formatReceiptCurrency(data.discountAmount, currencySymbol)}`
      );
    }
    lines.push(
      `Grand Total: ${formatReceiptCurrency(data.grandTotal, currencySymbol)}`
    );
    lines.push(
      `Payment:     ${data.paymentMethod || 'Cash'}`
    );
    lines.push('--------------------------------------');
    lines.push(config.thankYouMessage || 'Terima kasih atas kunjungan Anda.');

    navigator.clipboard.writeText(lines.join('\n'));
    toast.success('Receipt details copied to clipboard!');
  };

  if (!isOpen || !data) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
        {/* Modal Window Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative flex flex-col w-full max-w-xl max-h-[94vh] bg-slate-900 rounded-3xl border border-slate-700/80 shadow-2xl overflow-hidden select-none"
        >
          {/* Top Bar Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <ReceiptIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-mono font-black text-sm tracking-wide text-white">
                    {data.orderNumber}
                  </h3>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
                    Thermal Slip 80mm
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {data.customerName || 'Guest'} • {data.orderType || data.tableNumber || 'Dine In'}
                </p>
              </div>
            </div>

            {/* Actions in top bar */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                title="Copy Bill Text"
              >
                <Copy className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 transition"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Central Receipt Canvas (Rich Burgundy / Dark Backdrop like Reference Photo) */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#4a0e17] flex justify-center items-start scrollbar-thin scrollbar-thumb-stone-700">
            <div ref={receiptRef} className="my-auto transform transition-transform hover:scale-[1.01]">
              <ThermalReceipt
                data={data}
                config={config}
                currencySymbol={currencySymbol}
                isPrintOnly={false}
              />
            </div>
          </div>

          {/* Modal Footer Controls */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900 border-t border-slate-800 text-xs">
            <div className="hidden sm:flex items-center gap-2 text-slate-400 font-mono text-[11px]">
              <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-slate-300">Ctrl + P</span>
              <span>to send directly to printer</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 font-bold text-xs transition"
              >
                Done
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs shadow-lg shadow-emerald-500/25 transition active:scale-95"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
