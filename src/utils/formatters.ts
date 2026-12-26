export function formatCurrency(amount: number, currency = 'MYR'): string {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (currency === 'MYR') return `RM ${formatted}`;
  if (currency === 'USD') return `$${formatted}`;
  if (currency === 'SGD') return `S$${formatted}`;
  return `${currency} ${formatted}`;
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateNextNumber(prefix: string, existingNumbers: string[]): string {
  let maxNum = 0;
  for (const numStr of existingNumbers) {
    const match = numStr.match(/(\d+)$/);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val > maxNum) maxNum = val;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(4, '0')}`;
}
