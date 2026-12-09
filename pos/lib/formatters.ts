/**
 * Standardized currency formatting utility for the POS Terminal
 * Enforces uniform formatting: Rs. 2,450
 */
export function formatRs(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return 'Rs. 0';
  }
  const num = Math.round(Number(amount));
  return `Rs. ${num.toLocaleString('en-PK')}`;
}

export function formatRsWithDecimals(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return 'Rs. 0.00';
  }
  const num = Number(amount);
  return `Rs. ${num.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

