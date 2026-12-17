import { Link } from 'react-router-dom';
import NavBar from '../components/NavBar';

export default function PaymentCancelled() {
  return (
    <div className="container">
      <NavBar />
      <div className="payment-result">
        <div className="payment-result__inner">
          <div className="payment-result__icon payment-result__icon--failed" />
          <h1 className="payment-result__title">Payment cancelled</h1>
          <p className="payment-result__message">
            You have not been charged. You can try again at any time.
          </p>
          <div className="payment-result__actions">
            <Link to="/" className="btn-primary">
              Back to shop
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
