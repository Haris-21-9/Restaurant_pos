/**
 * Currency Standardization Helper
 * Strictly formats all financial values as `Rs. ` (e.g. `Rs. 5,090`).
 */
export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount);
  if (isNaN(num) || num === null || num === undefined) {
    return 'Rs. 0';
  }
  return `Rs. ${num.toLocaleString('en-PK', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

