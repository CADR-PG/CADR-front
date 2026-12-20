export type WalletInfo = {
  amount: number;
  currency: string;
};

export function parseWallet(value?: string): WalletInfo {
  const [amount, currency] = (value || '').split(' ');
  return {
    amount: Number(amount) || 0,
    currency: currency || 'PLN',
  };
}
