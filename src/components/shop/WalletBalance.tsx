import { useState } from 'react';
import useWalletBalance from '../../hooks/useWalletBalance';
import TopUpWalletModal from '../../modals/TopUpWalletModal';
import { parseWallet } from '../../utils/parseWallet';

export default function WalletBalance() {
  const wallet = useWalletBalance();
  const [topUpOpen, setTopUpOpen] = useState<boolean>(false);
  const { currency } = parseWallet(wallet.data?.data);

  return (
    <div className="shop__panel">
      <h3 className="shop__panel-title">Wallet</h3>
      <p className="shop__wallet-balance">
        {wallet.isPending ? '...' : wallet.data?.data || '0.00 PLN'}
      </p>
      <button className="btn-small" onClick={() => setTopUpOpen(true)}>
        Top up
      </button>
      <TopUpWalletModal
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        currency={currency}
      />
    </div>
  );
}
