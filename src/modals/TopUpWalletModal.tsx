import { useState } from 'react';
import Modal from './ManageProjectModal';
import useTopUpWallet from '../hooks/useTopUpWallet';
import { toMinorUnits } from '../utils/formatPrice';

type TopUpWalletModalProps = {
  open: boolean;
  onClose: () => void;
  currency: string;
};

const minAmount = 2;
const maxAmount = 1000;
const presets = [5, 10, 25, 50];

export default function TopUpWalletModal({
  open,
  onClose,
  currency,
}: TopUpWalletModalProps) {
  const topUp = useTopUpWallet();
  const [value, setValue] = useState<string>('10');
  const amount = Number(value);
  const valid = amount >= minAmount && amount <= maxAmount;
  const pending = topUp.status === 'pending' || topUp.status === 'success';

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid) return;
    topUp.mutate(toMinorUnits(amount));
  };

  return (
    <Modal open={open} onClose={onClose} title="Top up wallet">
      <form onSubmit={handleSubmit}>
        <div className="topup-presets">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`btn-small ${amount === preset ? 'btn-small--active' : ''}`}
              onClick={() => setValue(String(preset))}
            >
              {preset} {currency}
            </button>
          ))}
        </div>
        <div className="form-row">
          <label htmlFor="topup-amount" className="form-label">
            Amount ({currency})
          </label>
          <input
            id="topup-amount"
            className="input"
            type="number"
            min={minAmount}
            max={maxAmount}
            step={0.01}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
          />
          <p className="form-hint">
            Between {minAmount.toFixed(2)} and {maxAmount.toFixed(2)} {currency}
          </p>
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!valid || pending}
          >
            {pending ? 'Redirecting...' : 'Continue to Stripe'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
