export function formatPrice(amount: number, currency: string): string {
  if (amount <= 0) return 'Free';
  return `${amount.toFixed(2)} ${currency}`;
}

export function formatMoney(amount: number, currency: string | null): string {
  return `${amount.toFixed(2)} ${currency ?? ''}`.trim();
}

export function toMinorUnits(amount: number): number {
  return Math.round(amount * 100);
}

const stripeMinimums: Record<string, number> = {
  PLN: 2,
  EUR: 0.5,
  USD: 0.5,
};

export function isStripePayable(amount: number, currency: string): boolean {
  return amount >= (stripeMinimums[currency.toUpperCase()] ?? 0.5);
}

export function getStripeMinimum(currency: string): number {
  return stripeMinimums[currency.toUpperCase()] ?? 0.5;
}
