'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export interface ReceiptItem {
  id?: string | number;
  name: string;
  quantity: number;
  price: number;
  totalPrice?: number;
  notes?: string;
}

export interface ReceiptData {
  orderNumber: string;
  dateTime?: string | Date;
  cashierName?: string;
  orderType?: string;
  tableNumber?: string;
  customerName?: string;
  customerPhone?: string;
  items: ReceiptItem[];
  totalItems?: number;
  subtotal: number;
  taxRate?: number;
  taxAmount: number;
  discountAmount?: number;
  discountPercent?: number;
  rounding?: number;
  grandTotal: number;
  paymentMethod?: string;
  tenderedAmount?: number;
  changeDue?: number;
  notes?: string;
}

export interface ReceiptConfig {
  restaurantName: string;
  branchName: string;
  address: string;
  phone: string;
  footerText: string;
  thankYouMessage: string;
  paperWidth: '80mm' | '58mm';
  showQrCode: boolean;
  showLogo: boolean;
  logoUrl?: string;
}

export const DEFAULT_RECEIPT_CONFIG: ReceiptConfig = {
  restaurantName: 'The Kalasan',
  branchName: 'Cabang Ambarukmo Yogyakarta',
  address: 'Jl. Kalasan Raya No. 8, Yogyakarta',
  phone: 'Telp/WA: 0812-8546-4434',
  footerText: 'Kritik dan saran, keluhan, dan layanan pelanggan,\nscan QR di bawah ini.',
  thankYouMessage: 'Terima kasih atas kunjungan Anda.\nSilahkan datang kembali.',
  paperWidth: '80mm',
  showQrCode: true,
  showLogo: true,
  logoUrl: '',
};

export function formatReceiptCurrency(amount: number, symbol: string = 'Rp '): string {
  const cleanSymbol = symbol ? symbol.trim() : 'Rp';
  const num = Number(amount) || 0;

  // Format for Indonesian Rupiah (Rp): dot thousands separator, standard thermal look
  if (cleanSymbol.toLowerCase().includes('rp')) {
    const rounded = Math.round(num);
    const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `Rp ${formatted}`;
  }

  // Format for Pakistani / Indian Rupee (Rs.)
  if (cleanSymbol.toLowerCase().includes('rs')) {
    const formatted = num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `Rs. ${formatted}`;
  }

  // Format for Dollar ($), Euro (€), Pound (£), etc.
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${cleanSymbol} ${formatted}`;
}

export function formatReceiptDate(dateInput?: string | Date): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(date.getTime())) return new Date().toLocaleString();

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');

  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

interface ThermalReceiptProps {
  data: ReceiptData;
  config?: Partial<ReceiptConfig>;
  currencySymbol?: string;
  isPrintOnly?: boolean;
}

export default function ThermalReceipt({
  data,
  config = {},
  currencySymbol = 'Rp ',
  isPrintOnly = false,
}: ThermalReceiptProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  const cfg: ReceiptConfig = {
    ...DEFAULT_RECEIPT_CONFIG,
    ...config,
  };

  const isRp = (currencySymbol || '').toLowerCase().includes('rp');

  // Generate QR Code data URL matching order
  useEffect(() => {
    const qrPayload = JSON.stringify({
      order: data.orderNumber,
      total: data.grandTotal,
      date: data.dateTime || new Date().toISOString(),
      cashier: data.cashierName || 'Cashier',
    });

    QRCode.toDataURL(qrPayload, {
      width: 140,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => setQrCodeUrl(url))
      .catch(() => {
        // Fallback: simple text qr
        QRCode.toDataURL(`BILL:${data.orderNumber}`, { width: 140, margin: 1 })
          .then((url) => setQrCodeUrl(url))
          .catch(() => {});
      });
  }, [data]);

  // Total items sum
  const calculatedTotalItems =
    data.totalItems ??
    (data.items || []).reduce((acc, it) => acc + (Number(it.quantity) || 1), 0);

  // Determine order type / channel label
  const channelDisplay = (() => {
    if (data.tableNumber && data.tableNumber.toLowerCase().includes('table')) {
      return `Dine In (${data.tableNumber})`;
    }
    if (data.orderType) {
      if (data.orderType.toLowerCase().includes('dine')) return 'Dine In';
      if (data.orderType.toLowerCase().includes('take') || data.orderType.toLowerCase().includes('to go'))
        return 'Take Away';
      if (data.orderType.toLowerCase().includes('delivery')) return 'Delivery';
      return data.orderType;
    }
    if (data.tableNumber) return data.tableNumber;
    return 'Dine In';
  })();

  const taxLabel = isRp
    ? `Pajak ${data.taxRate || 10}%:`
    : `Tax ${data.taxRate || 10}%:`;

  return (
    <div
      className={`thermal-receipt-paper bg-white text-black font-mono leading-tight select-text ${
        isPrintOnly ? '' : 'p-6 sm:p-8 shadow-2xl rounded-sm border border-stone-200'
      }`}
      style={{
        width: cfg.paperWidth === '58mm' ? '58mm' : '80mm',
        maxWidth: '100%',
        margin: '0 auto',
        fontFamily: "'Courier New', Courier, monospace",
        fontSize: '12px',
        color: '#000000',
        backgroundColor: '#ffffff',
      }}
    >
      {/* 1. Brand Logo & Header */}
      <div className="text-center space-y-1 pb-2">
        {cfg.showLogo && (
          <div className="flex items-center justify-center gap-2 mb-1">
            {cfg.logoUrl ? (
              <img
                src={cfg.logoUrl}
                alt="Brand Logo"
                className="h-8 w-8 object-contain filter grayscale contrast-200"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              /* Authentic Stylized Rooster Silhouette Icon */
              <svg
                className="h-9 w-9 text-black fill-current shrink-0"
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Detailed Rooster Silhouette */}
                <path
                  d="M60 22C57 16 52 14 46 17C43 14 38 15 37 19C34 18 30 21 31 25C26 27 23 32 25 38C26 41 29 43 32 44C30 47 28 51 27 56C23 52 18 51 14 54C11 56 10 61 12 65C14 69 19 72 24 71C25 74 27 77 30 80L28 92L32 92L34 83C37 84 41 85 45 85C50 85 55 83 59 80L61 92L65 92L63 77C68 73 72 67 74 60C78 63 83 62 87 58C90 54 90 48 86 44C84 42 81 41 78 41C80 36 78 30 74 26C70 22 65 21 60 22ZM48 27C50 27 52 29 52 31C52 33 50 35 48 35C46 35 44 33 44 31C44 29 46 27 48 27ZM62 38C58 43 51 46 44 46C41 46 38 45 35 44C34 40 35 36 37 33C40 33 43 34 46 34C52 34 58 35 62 38Z"
                  fill="black"
                />
              </svg>
            )}
            <h1
              className="text-xl sm:text-2xl font-black tracking-wider text-black uppercase"
              style={{ fontFamily: "'Brush Script MT', 'Segoe Script', cursive, sans-serif" }}
            >
              {cfg.restaurantName}
            </h1>
          </div>
        )}

        {!cfg.showLogo && (
          <h1 className="text-lg font-black tracking-wider text-black uppercase">
            {cfg.restaurantName}
          </h1>
        )}

        <p className="text-[11px] font-bold tracking-tight text-black">
          {cfg.branchName}
        </p>

        {/* Dashed Separator */}
        <div className="overflow-hidden text-[11px] tracking-widest text-black pt-1">
          ----------------------------------------------
        </div>

        <p className="text-[10px] text-black leading-snug">
          {cfg.address}
        </p>
        <p className="text-[10px] text-black">
          {cfg.phone}
        </p>
      </div>

      {/* Dashed Separator */}
      <div className="overflow-hidden text-[11px] tracking-widest text-black text-center pb-1">
        ----------------------------------------------
      </div>

      {/* 2. Order Metadata Information */}
      <div className="text-[11px] space-y-0.5 text-black">
        <div className="flex justify-between items-center">
          <span>{isRp ? 'No. Order' : 'Order No.'}</span>
          <span className="font-bold">{data.orderNumber}</span>
        </div>
        <div className="flex justify-between items-center">
          <span>{isRp ? 'Tanggal' : 'Date'}</span>
          <span>{formatReceiptDate(data.dateTime)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span>{isRp ? 'Kasir' : 'Cashier'}</span>
          <span className="font-bold">{data.cashierName || 'Kasir 1'}</span>
        </div>
        <div className="flex justify-between items-center">
          <span>{isRp ? 'Tipe Order' : 'Order Type'}</span>
          <span className="font-bold">{channelDisplay}</span>
        </div>
        {data.customerName && (
          <div className="flex justify-between items-center">
            <span>{isRp ? 'Pelanggan' : 'Customer'}</span>
            <span>{data.customerName}</span>
          </div>
        )}
      </div>

      {/* Dashed Separator */}
      <div className="overflow-hidden text-[11px] tracking-widest text-black text-center py-1">
        ----------------------------------------------
      </div>

      {/* 3. Items Ordered Breakdown */}
      <div className="space-y-1.5 py-1">
        {(data.items && data.items.length > 0) ? (
          data.items.map((item, idx) => {
            const unitPrice = Number(item.price) || 0;
            const lineTotal = item.totalPrice ?? unitPrice * item.quantity;

            return (
              <div key={idx} className="space-y-0.5 text-black">
                {/* Dish Name */}
                <div className="font-bold text-[11px] text-black break-words leading-tight">
                  {item.name}
                </div>

                {/* Qty x Price and Line Total */}
                <div className="flex justify-between items-baseline text-[11px]">
                  <span className="pl-2">
                    {item.quantity} x {formatReceiptCurrency(unitPrice, currencySymbol)}
                  </span>
                  <span className="font-bold">
                    {formatReceiptCurrency(lineTotal, currencySymbol)}
                  </span>
                </div>

                {/* Special Instructions Note if present */}
                {item.notes && (
                  <div className="text-[10px] pl-3 italic text-stone-700">
                    * {item.notes}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-2 text-stone-500 italic text-[11px]">
            Package Menu • {formatReceiptCurrency(data.grandTotal, currencySymbol)}
          </div>
        )}
      </div>

      {/* Dashed Separator */}
      <div className="overflow-hidden text-[11px] tracking-widest text-black text-center py-1">
        ----------------------------------------------
      </div>

      {/* 4. Financial Calculations & Summary Totals */}
      <div className="space-y-1 text-[11px] text-black">
        <div className="flex justify-between items-center">
          <span className="font-bold">Total Items: {calculatedTotalItems}</span>
          <div className="flex justify-between items-center w-36">
            <span>Subtotal:</span>
            <span className="font-mono">
              {formatReceiptCurrency(data.subtotal || data.grandTotal, currencySymbol)}
            </span>
          </div>
        </div>

        {Number(data.taxAmount) > 0 && (
          <div className="flex justify-end">
            <div className="flex justify-between items-center w-36">
              <span>{taxLabel}</span>
              <span className="font-mono">
                {formatReceiptCurrency(data.taxAmount, currencySymbol)}
              </span>
            </div>
          </div>
        )}

        {Number(data.discountAmount) > 0 && (
          <div className="flex justify-end">
            <div className="flex justify-between items-center w-36">
              <span>{isRp ? 'Diskon:' : 'Discount:'}</span>
              <span className="font-mono">
                -{formatReceiptCurrency(data.discountAmount || 0, currencySymbol)}
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <div className="flex justify-between items-center w-36">
            <span>{isRp ? 'Total Bill:' : 'Total Bill:'}</span>
            <span className="font-mono">
              {formatReceiptCurrency(data.grandTotal, currencySymbol)}
            </span>
          </div>
        </div>

        <div className="flex justify-end">
          <div className="flex justify-between items-center w-36">
            <span>{isRp ? 'Pembulatan:' : 'Rounding:'}</span>
            <span className="font-mono">
              {formatReceiptCurrency(data.rounding || 0, currencySymbol)}
            </span>
          </div>
        </div>

        {/* Grand Total Line */}
        <div className="flex justify-end pt-0.5">
          <div className="flex justify-between items-center w-36 text-[12px] font-black border-t border-black pt-1">
            <span>Grand Total:</span>
            <span>
              {formatReceiptCurrency(data.grandTotal, currencySymbol)}
            </span>
          </div>
        </div>

        {/* Payment Method Line */}
        <div className="flex justify-end pt-0.5">
          <div className="flex justify-between items-center w-36 font-bold">
            <span className="capitalize">{data.paymentMethod || 'Cash'}:</span>
            <span>
              {formatReceiptCurrency(data.grandTotal, currencySymbol)}
            </span>
          </div>
        </div>

        {/* Tendered and Change (When Tendered > 0) */}
        {Number(data.tenderedAmount) > 0 && Number(data.tenderedAmount) >= data.grandTotal && (
          <>
            <div className="flex justify-end">
              <div className="flex justify-between items-center w-36 text-[10px]">
                <span>{isRp ? 'Tunai / Bayar:' : 'Tendered:'}</span>
                <span>
                  {formatReceiptCurrency(data.tenderedAmount || 0, currencySymbol)}
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <div className="flex justify-between items-center w-36 text-[10px]">
                <span>{isRp ? 'Kembalian:' : 'Change:'}</span>
                <span>
                  {formatReceiptCurrency(data.changeDue || Math.max(0, (data.tenderedAmount || 0) - data.grandTotal), currencySymbol)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 5. Customer Feedback & QR Code Section */}
      <div className="pt-4 text-center space-y-2">
        {cfg.footerText && (
          <p className="text-[10px] leading-tight text-black whitespace-pre-line">
            {cfg.footerText}
          </p>
        )}

        {/* Centered QR Code */}
        {cfg.showQrCode && qrCodeUrl && (
          <div className="flex justify-center py-1">
            <img
              src={qrCodeUrl}
              alt="Receipt Verification QR"
              className="h-24 w-24 object-contain mx-auto"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        )}

        {/* Thank You Note */}
        {cfg.thankYouMessage && (
          <p className="text-[10px] leading-tight font-medium text-black whitespace-pre-line pt-1">
            {cfg.thankYouMessage}
          </p>
        )}
      </div>

      {/* Bottom Tear-Off Spacing for Thermal Cutter */}
      <div className="h-6" />
    </div>
  );
}
