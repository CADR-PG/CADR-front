import { useEffect, useState } from 'react';
import Modal from './ManageProjectModal';
import useBuyGame from '../hooks/useBuyGame';
import useWalletBalance from '../hooks/useWalletBalance';
import { PaymentMethod, StoreGame } from '../types/Shop';
import {
  formatPrice,
  getStripeMinimum,
  isStripePayable,
} from '../utils/formatPrice';
import { parseWallet } from '../utils/parseWallet';

type BuyGameModalProps = {
  game: StoreGame | null;
  onClose: () => void;
};

export default function BuyGameModal({ game, onClose }: BuyGameModalProps) {
  const buyGame = useBuyGame();
  const wallet = useWalletBalance();
  const [method, setMethod] = useState<PaymentMethod>('Stripe');
  const buying = buyGame.status === 'pending';

  const stripeAvailable = game
    ? isStripePayable(game.amount, game.currency)
    : true;

  useEffect(() => {
    setMethod(stripeAvailable ? 'Stripe' : 'Wallet');
  }, [game?.id, stripeAvailable]);

  if (!game) return null;

  const isFree = game.amount <= 0;
  const walletInfo = parseWallet(wallet.data?.data);
  const walletCovers =
    walletInfo.currency === game.currency && walletInfo.amount >= game.amount;

  const handleConfirm = () => {
    buyGame.mutate(
      {
        gameId: game.id,
        paymentMethod: isFree ? 'Stripe' : method,
      },
      { onSuccess: onClose },
    );
  };

  const confirmLabel = () => {
    if (buying) return 'Processing...';
    if (isFree) return 'Add to library';
    return method === 'Stripe' ? 'Pay with Stripe' : 'Pay with wallet';
  };

  return (
    <Modal
      open={!!game}
      onClose={onClose}
      title={isFree ? 'Get game' : 'Buy game'}
    >
      <div className="buy-summary">
        <div className="buy-summary__row">
          <span>Game</span>
          <strong>{game.title}</strong>
        </div>
        <div className="buy-summary__row">
          <span>Price</span>
          <strong>{formatPrice(game.amount, game.currency)}</strong>
        </div>
        {!isFree && (
          <div className="buy-summary__row">
            <span>Wallet balance</span>
            <strong>{wallet.data?.data || '0.00 PLN'}</strong>
          </div>
        )}
      </div>
      {!isFree && (
        <div className="payment-methods">
          <label
            className={`payment-method ${method === 'Stripe' ? 'payment-method--active' : ''} ${stripeAvailable ? '' : 'payment-method--disabled'}`}
          >
            <input
              type="radio"
              name="payment-method"
              checked={method === 'Stripe'}
              disabled={!stripeAvailable}
              onChange={() => setMethod('Stripe')}
            />
            <span className="payment-method__label">Card (Stripe)</span>
            {!stripeAvailable && (
              <span className="payment-method__hint">
                Minimum {getStripeMinimum(game.currency).toFixed(2)}{' '}
                {game.currency}
              </span>
            )}
          </label>
          <label
            className={`payment-method ${method === 'Wallet' ? 'payment-method--active' : ''} ${walletCovers ? '' : 'payment-method--disabled'}`}
          >
            <input
              type="radio"
              name="payment-method"
              checked={method === 'Wallet'}
              disabled={!walletCovers}
              onChange={() => setMethod('Wallet')}
            />
            <span className="payment-method__label">Wallet</span>
            {!walletCovers && (
              <span className="payment-method__hint">Insufficient funds</span>
            )}
          </label>
        </div>
      )}
      <div className="modal-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
          disabled={buying}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleConfirm}
          disabled={buying}
        >
          {confirmLabel()}
        </button>
      </div>
    </Modal>
  );
}
