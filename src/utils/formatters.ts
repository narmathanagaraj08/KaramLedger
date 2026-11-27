// Indian currency and number formatting helpers

/**
 * Reliable currency rounding to integer paise (or explicit decimal places).
 * Prevents IEEE 754 binary floating-point round-down errors (e.g., 29.075 -> 29.08).
 */
export function roundToPaise(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function formatINR(val: number, decimals: number = 2): string {
  const isNegative = val < 0;
  const absVal = Math.abs(val);

  // Reliable decimal rounding to specified decimal places
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((absVal + Number.EPSILON) * factor) / factor;
  const fixed = rounded.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');

  // Format integer part using Indian numbering system (xx,xx,xxx)
  let lastThree = intPart.substring(intPart.length - 3);
  const otherNumbers = intPart.substring(0, intPart.length - 3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const formattedInt = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;

  const result = decimals > 0 ? `₹${formattedInt}.${decPart}` : `₹${formattedInt}`;
  return isNegative ? `-${result}` : result;
}

export function formatNumber(val: number, decimals: number = 0): string {
  return val.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercentage(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}%`;
}
