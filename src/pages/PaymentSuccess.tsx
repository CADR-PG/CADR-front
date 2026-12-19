import { Link } from 'react-router-dom';
import NavBar from '../components/NavBar';
import useAuth from '../hooks/useAuth';
import usePaymentStatus from '../hooks/usePaymentStatus';
import { formatMoney } from '../utils/formatPrice';

export default function PaymentSuccess() {
  useAuth();
  const { order, isPending } = usePaymentStatus();
  const failed =
    !!order && ['Failed', 'Expired', 'Refunded'].includes(order.status);

  const title = () => {
    if (isPending) return 'Confirming your payment...';
    if (failed) return 'Payment was not completed';
    return 'Payment confirmed';
  };

  const message = () => {
    if (isPending) return 'This usually takes a few seconds.';
    if (failed) return `Order status: ${order?.status}.`;
    if (order?.isWalletTopUp) {
      return `${formatMoney(order.amount, order.currency)} was added to your wallet.`;
    }
    return `${order?.gameTitle ?? 'Your game'} is now in your library.`;
  };

  return (
    <div className="container">
      <NavBar />
      <div className="payment-result">
        <div className="payment-result__inner">
          <div
            className={`payment-result__icon ${isPending ? 'payment-result__icon--pending' : ''} ${failed ? 'payment-result__icon--failed' : ''}`}
          />
          <h1 className="payment-result__title">{title()}</h1>
          <p className="payment-result__message">{message()}</p>
          <div className="payment-result__actions">
            <Link to="/" className="btn-primary">
              Back to shop
            </Link>
            <Link to="/orders" className="btn-small">
              My orders
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
