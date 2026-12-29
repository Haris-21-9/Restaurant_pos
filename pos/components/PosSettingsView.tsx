'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Printer,
  Coins,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  ArrowLeft,
  RotateCcw,
  Receipt,
  Store,
  Wifi,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { DEFAULT_RECEIPT_CONFIG } from '@/components/ThermalReceipt';

export default function PosSettingsView() {
  const {
    setActiveNavbarTab,
    theme,
    setTheme,
    soundEnabled,
    toggleSound,
    playBeep,
    currencySymbol,
    taxRate,
    terminalId,
    receiptPrinterConnected,
    cashDrawerConnected,
    setCashDrawerConnected,
    receiptConfig,
    updateReceiptConfig,
    openReceiptModal,
    autoPrintReceiptOnCheckout,
    setAutoPrintReceiptOnCheckout,
    restaurantName,
  } = useCart();

  const [printKitchenKot, setPrintKitchenKot] = useState(true);
  const [testPrintStatus, setTestPrintStatus] = useState<string | null>(null);
  const [openDrawerStatus, setOpenDrawerStatus] = useState<string | null>(null);

  const handleTestPrint = () => {
    playBeep('checkout');
    setTestPrintStatus('Opening thermal receipt preview & sending to printer...');

    const sampleData = {
      orderNumber: '#KL-0512',
      dateTime: new Date().toISOString(),
      cashierName: 'Cashier On Duty',
      orderType: 'Dine In',
      tableNumber: 'Table 08',
      customerName: 'Walk-in Guest',
      items: [
        {
          name: 'Special Chicken Biryani',
          quantity: 2,
          price: 450,
          totalPrice: 900,
        },
        {
          name: 'Fresh Lime Soda',
          quantity: 2,
          price: 120,
          totalPrice: 240,
        },
      ],
      totalItems: 4,
      subtotal: 1140,
      taxRate: taxRate || 5,
      taxAmount: Math.round(1140 * ((taxRate || 5) / 100)),
      discountAmount: 0,
      rounding: 0,
      grandTotal: Math.round(1140 * (1 + (taxRate || 5) / 100)),
      paymentMethod: 'Cash',
    };

    openReceiptModal(sampleData, true);

    setTimeout(() => {
      setTestPrintStatus('Sample receipt opened & sent to print spooler!');
      setTimeout(() => setTestPrintStatus(null), 3500);
    }, 600);
  };

  const handleOpenDrawer = () => {
    playBeep('add');
    setOpenDrawerStatus('Drawer kick command sent (RJ12 pulse 24V).');
    setTimeout(() => setOpenDrawerStatus(null), 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.15 }}
      className="w-full max-w-5xl mx-auto space-y-6 pb-16 select-none"
    >
      {/* 1. Header */}
      <div className="flex items-center gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveNavbarTab('pos')}
          className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 transition shadow-2xs dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
          title="Back to POS Catalog"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white font-sans">
            Terminal Settings & Hardware
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure receipt printer, cash drawer, audio alerts, and interface theme
          </p>
        </div>
      </div>

      {/* Hardware: Receipt Printer & Cash Drawer */}
      <div className="space-y-3">
        <h3 className="text-xs font-black tracking-wider uppercase text-slate-400 font-mono">
          Hardware & Peripheral Devices
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Thermal Receipt Printer Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4.5 space-y-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <Printer className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    Thermal Receipt Printer
                  </h4>
                  <p className="text-[11px] font-mono text-slate-400">
                    EPSON TM-T88VI ({receiptConfig.paperWidth || '80mm'} USB/LAN)
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  receiptPrinterConnected
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span>{receiptPrinterConnected ? 'Ready' : 'Offline'}</span>
              </span>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <label className="flex items-center justify-between cursor-pointer">
                <span>Auto-print receipt on order checkout</span>
                <input
                  type="checkbox"
                  checked={autoPrintReceiptOnCheckout}
                  onChange={(e) => {
                    setAutoPrintReceiptOnCheckout(e.target.checked);
                    try {
                      localStorage.setItem('pos_auto_print_receipt', e.target.checked ? 'true' : 'false');
                    } catch {}
                  }}
                  className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span>Print Kitchen KOT order copy</span>
                <input
                  type="checkbox"
                  checked={printKitchenKot}
                  onChange={(e) => setPrintKitchenKot(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleTestPrint}
              className="w-full rounded-2xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:border-emerald-500 hover:text-emerald-600 transition shadow-2xs dark:border-slate-700 dark:text-slate-300 dark:hover:border-emerald-400 cursor-pointer"
            >
              Print Test Receipt
            </button>
            {testPrintStatus && (
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 text-center">
                {testPrintStatus}
              </p>
            )}
          </div>

          {/* Cash Drawer Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4.5 space-y-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    Electric Cash Drawer
                  </h4>
                  <p className="text-[11px] font-mono text-slate-400">
                    RJ12 Interface connected to Printer
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span>Active</span>
              </span>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <label className="flex items-center justify-between cursor-pointer">
                <span>Pop drawer automatically on Cash payment</span>
                <input
                  type="checkbox"
                  checked={cashDrawerConnected}
                  onChange={(e) => setCashDrawerConnected(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span>Log manual drawer openings in audit trail</span>
                <input
                  type="checkbox"
                  defaultChecked
                  className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleOpenDrawer}
              className="w-full rounded-2xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:border-amber-500 hover:text-amber-600 transition shadow-2xs dark:border-slate-700 dark:text-slate-300 dark:hover:border-amber-400 cursor-pointer"
            >
              Pop Open Drawer Manually
            </button>
            {openDrawerStatus && (
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 text-center">
                {openDrawerStatus}
              </p>
            )}
          </div>
        </div>

        {/* Receipt Layout Customization */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 space-y-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 mt-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Receipt className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  Thermal Receipt Layout &amp; Header
                </h4>
                <p className="text-xs text-slate-400">
                  Address, contact details, paper width, and footer note on printed slips
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => updateReceiptConfig(DEFAULT_RECEIPT_CONFIG)}
              className="text-xs font-bold text-slate-400 hover:text-emerald-600 flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">
                Branch / Counter Name
              </label>
              <input
                type="text"
                value={receiptConfig.branchName}
                onChange={(e) => updateReceiptConfig({ branchName: e.target.value })}
                placeholder="Main Counter"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">
                Address Line
              </label>
              <input
                type="text"
                value={receiptConfig.address}
                onChange={(e) => updateReceiptConfig({ address: e.target.value })}
                placeholder="Restaurant Address Line"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">
                Phone / WhatsApp Contact
              </label>
              <input
                type="text"
                value={receiptConfig.phone}
                onChange={(e) => updateReceiptConfig({ phone: e.target.value })}
                placeholder="Tel: +92 300 1234567"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">
                Paper Roll Format
              </label>
              <div className="flex gap-2 mt-1">
                {(['80mm', '58mm'] as const).map((width) => (
                  <button
                    key={width}
                    type="button"
                    onClick={() => updateReceiptConfig({ paperWidth: width })}
                    className={`flex-1 rounded-xl py-2 font-mono font-bold transition border cursor-pointer ${
                      receiptConfig.paperWidth === width
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    {width} {width === '80mm' ? '(Standard 80mm)' : '(Compact 58mm)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-end space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={receiptConfig.showLogo}
                  onChange={(e) => updateReceiptConfig({ showLogo: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                />
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Include Restaurant Logo on Header
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={receiptConfig.showQrCode}
                  onChange={(e) => updateReceiptConfig({ showQrCode: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                />
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Generate Customer Care QR Code
                </span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">
                Customer Care / Feedback Note
              </label>
              <textarea
                rows={2}
                value={receiptConfig.footerText}
                onChange={(e) => updateReceiptConfig({ footerText: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2 font-mono text-[11px] text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">
                Thank You Farewell Message
              </label>
              <textarea
                rows={2}
                value={receiptConfig.thankYouMessage}
                onChange={(e) => updateReceiptConfig({ thankYouMessage: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2 font-mono text-[11px] text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleTestPrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm transition cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Preview &amp; Test Print Receipt</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Appearance & Audio Settings */}
      <div className="space-y-3">
        <h3 className="text-xs font-black tracking-wider uppercase text-slate-400 font-mono">
          Terminal Appearance & Audio Feedback
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Light / Dark Mode Toggle */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4.5 space-y-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h4 className="text-sm font-black text-slate-900 dark:text-white">
              Interface Theme
            </h4>
            <p className="text-xs text-slate-400">
              Choose your preferred visual theme for bright dining rooms or low-light evening service:
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTheme('light');
                  document.documentElement.classList.remove('dark');
                  localStorage.setItem('pos_theme', 'light');
                }}
                className={`flex items-center justify-center gap-2 rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                  theme === 'light'
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 shadow-2xs ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Sun className="h-4 w-4 text-amber-500" />
                <span>Light Mode</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  document.documentElement.classList.add('dark');
                  localStorage.setItem('pos_theme', 'dark');
                }}
                className={`flex items-center justify-center gap-2 rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                  theme === 'dark'
                    ? 'border-emerald-500 bg-slate-800 text-emerald-400 shadow-2xs ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Moon className="h-4 w-4 text-emerald-400" />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>

          {/* Sound & Haptic Beeper */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4.5 space-y-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex justify-between items-center">
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                Audio Cues & Beeper
              </h4>
              <button
                type="button"
                onClick={() => playBeep('checkout')}
                className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
              >
                Test Sound
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Plays high-frequency pleasant confirmation chime when items are added to cart or checkout completes:
            </p>

            <button
              type="button"
              onClick={toggleSound}
              className={`flex w-full items-center justify-between rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                soundEnabled
                  ? 'border-emerald-500 bg-emerald-50/70 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                )}
                <span>{soundEnabled ? 'Synthesizer Audio Enabled' : 'Terminal Muted'}</span>
              </div>
              <span className="text-[11px] font-bold">
                {soundEnabled ? 'Active' : 'Disabled'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
