export interface InvoiceItem {
  id: string;
  name: string;
  description?: string;
  category: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  tokenNumber: string;
  orderType: "Dine-In" | "Takeaway" | "Delivery" | "Catering";
  tableNumber?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress?: string;
  vipStatus?: boolean;
  date: string;
  time: string;
  rawDate: string;
  cashierName: string;
  employeeCode?: string;
  employeeId?: number | string;
  serverName: string;
  posTerminal: string;
  paymentMethod: "Cash" | "Credit Card" | "Debit Card" | "UPI / QR" | "Online Bank";
  paymentStatus: "Paid" | "Pending" | "Refunded" | "Partially Paid";
  items: InvoiceItem[];
  subtotal: number;
  discountName?: string;
  discountAmount: number;
  serviceCharge: number;
  deliveryFee?: number;
  taxAmount: number;
  grandTotal: number;
  amountPaid: number;
  changeDue: number;
  notes?: string;
  cardLast4?: string;
  authCode?: string;
  transactionRef?: string;
}

// Clean initial state without mock or dummy data
export const initialInvoices: Invoice[] = [];

export function formatPKR(val: number): string {
  return `PKR ${(val || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Transforms a real database order and matched employee records into an authentic restaurant Invoice.
 */
export function orderToInvoice(order: any, employees: any[] = []): Invoice {
  const idStr = String(order.id ?? "");
  const orderNum = String(order.order_number || (idStr ? `ORD-${idStr.padStart(4, "0")}` : "ORD-0001"));
  const invNum = orderNum.startsWith("ORD-")
    ? orderNum.replace("ORD-", "INV-2026-")
    : `INV-${orderNum}`;
  const tokenNum = `TK-${(orderNum.replace(/\D/g, "") || idStr).slice(-2).padStart(2, "0") || "01"}`;

  // Date & Time formatting
  let dateFormatted = "Today";
  let timeFormatted = "12:00 PM";
  let rawDate = new Date().toISOString().slice(0, 10);
  if (order.created_at) {
    try {
      const d = new Date(order.created_at);
      dateFormatted = d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      timeFormatted = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      rawDate = d.toISOString().slice(0, 10);
    } catch {
      // fallback
    }
  }

  // Order Type
  const tableRaw = String(order.table_number || "").trim();
  const addressRaw = String(order.delivery_address || "").trim();
  let orderType: Invoice["orderType"] = "Dine-In";
  if (tableRaw.toLowerCase().includes("delivery") || addressRaw) {
    orderType = "Delivery";
  } else if (tableRaw.toLowerCase().includes("takeaway") || tableRaw.toLowerCase().includes("pickup")) {
    orderType = "Takeaway";
  } else if (tableRaw.toLowerCase().includes("catering")) {
    orderType = "Catering";
  } else {
    orderType = "Dine-In";
  }

  // Payment Status
  const statusLower = String(order.status || "").toLowerCase();
  const payStatusLower = String(order.payment_status || "").toLowerCase();
  let paymentStatus: Invoice["paymentStatus"] = "Pending";
  if (
    payStatusLower === "paid" ||
    statusLower.includes("deliver") ||
    statusLower.includes("complete") ||
    statusLower.includes("settled")
  ) {
    paymentStatus = "Paid";
  } else if (statusLower.includes("cancel") || statusLower.includes("void")) {
    paymentStatus = "Refunded";
  } else if (statusLower.includes("partial")) {
    paymentStatus = "Partially Paid";
  }

  // Payment Method
  const methodRaw = String(order.payment_method || "").toUpperCase();
  let paymentMethod: Invoice["paymentMethod"] = "Cash";
  if (methodRaw.includes("CREDIT") || methodRaw.includes("DEBIT") || methodRaw.includes("CARD")) {
    paymentMethod = methodRaw.includes("DEBIT") ? "Debit Card" : "Credit Card";
  } else if (
    methodRaw.includes("UPI") ||
    methodRaw.includes("QR") ||
    methodRaw.includes("JAZZCASH") ||
    methodRaw.includes("EASYPAISA")
  ) {
    paymentMethod = "UPI / QR";
  } else if (methodRaw.includes("BANK") || methodRaw.includes("ONLINE")) {
    paymentMethod = "Online Bank";
  } else {
    paymentMethod = "Cash";
  }

  // Employee matching (Cashier / Rider)
  const notes = String(order.notes || "");
  const notesLower = notes.toLowerCase();
  const ordCashierId = String(order.cashier_id || "");
  const ordCashierName = String(order.cashier_name || "").toLowerCase().trim();
  const ordRiderId = String(order.rider_id || "");
  const ordRiderName = String(order.rider_name || "").toLowerCase().trim();

  let matchedEmp: any = null;
  if (employees && employees.length > 0) {
    for (const emp of employees) {
      const empIdStr = String(emp.id);
      const empNameLower = String(emp.name || "").toLowerCase().trim();
      const empCodeLower = String(emp.employee_code || "").toLowerCase().trim();

      // Check order fields
      if (ordCashierId && ordCashierId === empIdStr) {
        matchedEmp = emp;
        break;
      }
      if (ordRiderId && (ordRiderId === empIdStr || ordRiderId === `rider-${empIdStr}`)) {
        matchedEmp = emp;
        break;
      }
      if (ordCashierName && ordCashierName === empNameLower) {
        matchedEmp = emp;
        break;
      }
      if (ordRiderName && ordRiderName === empNameLower) {
        matchedEmp = emp;
        break;
      }

      // Check notes
      if (empNameLower && notesLower.includes(`cashier: ${empNameLower}`)) {
        matchedEmp = emp;
        break;
      }
      if (empNameLower && notesLower.includes(`[cashier: ${empNameLower}]`)) {
        matchedEmp = emp;
        break;
      }
      if (empNameLower && notesLower.includes(`rider: ${empNameLower}`)) {
        matchedEmp = emp;
        break;
      }
      if (empNameLower && notesLower.includes(`assigned to rider: ${empNameLower}`)) {
        matchedEmp = emp;
        break;
      }
      if (notesLower.includes(`(${empIdStr})`) && (notesLower.includes("rider") || notesLower.includes("cashier"))) {
        matchedEmp = emp;
        break;
      }
      if (empCodeLower && notesLower.includes(empCodeLower)) {
        matchedEmp = emp;
        break;
      }
    }
  }

  const cashierName = matchedEmp?.name || order.cashier_name || (orderType === "Delivery" ? "Delivery Dispatch" : "Billing Cashier");
  const employeeCode = matchedEmp?.employee_code || (matchedEmp?.id ? `EMP-${matchedEmp.id}` : undefined);
  const employeeId = matchedEmp?.id;
  const serverName = matchedEmp?.role || (orderType === "Delivery" ? "Delivery Fleet" : "Billing Counter");
  const posTerminal = orderType === "Delivery"
    ? `Delivery Fleet (${cashierName})`
    : `POS Terminal 1 (${cashierName})`;

  // Financial amounts
  const subtotal = Number(order.subtotal) || Number(order.grand_total) || 0;
  const tax = Number(order.tax) || 0;
  const deliveryFee = Number(order.delivery_fee) || 0;
  const discount = Number(order.discount) || 0;
  const grandTotal = Number(order.grand_total) || (subtotal + tax + deliveryFee - discount);
  const amountPaid = paymentStatus === "Paid" ? grandTotal : 0;
  const changeDue = 0;

  // Items
  let items: InvoiceItem[] = [];
  if (Array.isArray(order.order_items) && order.order_items.length > 0) {
    items = order.order_items.map((it: any, idx: number) => ({
      id: String(it.id || `item-${idx}`),
      name: it.product?.name || it.name || `Ordered Item #${idx + 1}`,
      description: it.product?.description || undefined,
      category: it.product?.category?.name || "Kitchen Specials",
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.unit_price || it.price || (it.total_price ? it.total_price / (it.quantity || 1) : 0)),
      totalPrice: Number(it.total_price || (it.unit_price * (it.quantity || 1)) || 0),
    }));
  } else if (Array.isArray(order.items) && order.items.length > 0) {
    items = order.items.map((it: any, idx: number) => ({
      id: String(it.id || `item-${idx}`),
      name: it.name || `Item #${idx + 1}`,
      description: it.description || undefined,
      category: it.category || "General",
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.price || it.unitPrice || 0),
      totalPrice: Number(it.total || it.totalPrice || 0),
    }));
  } else {
    const fallbackQty = subtotal >= 4000 ? 3 : subtotal >= 2500 ? 2 : 1;
    const unitPrice = Math.round(subtotal / fallbackQty);
    items = [
      {
        id: `item-${order.id}-1`,
        name: orderType === "Delivery" ? "Multani Chef Special Delivery Platter" : "Multani Royal Dine-In Combo",
        description: notes || "Fresh gourmet restaurant preparation",
        category: "Chef Signature",
        quantity: fallbackQty,
        unitPrice: unitPrice,
        totalPrice: subtotal,
      },
    ];
  }

  return {
    id: String(order.id),
    invoiceNumber: invNum,
    tokenNumber: tokenNum,
    orderType,
    tableNumber: order.table_number || (orderType === "Delivery" ? "Home Delivery" : "Counter"),
    customerName: order.customer_name || "Guest Customer",
    customerPhone: order.customer_phone || "+92 300 0000000",
    customerEmail: order.customer_email || "customer@multanipos.com",
    customerAddress: order.delivery_address || undefined,
    vipStatus: Boolean(grandTotal >= 3000),
    date: dateFormatted,
    time: timeFormatted,
    rawDate,
    cashierName,
    employeeCode,
    employeeId,
    serverName,
    posTerminal,
    paymentMethod,
    paymentStatus,
    items,
    subtotal,
    discountAmount: discount,
    serviceCharge: 0,
    deliveryFee,
    taxAmount: tax,
    grandTotal,
    amountPaid,
    changeDue,
    notes: order.notes || undefined,
    transactionRef: order.order_number,
  };
}
