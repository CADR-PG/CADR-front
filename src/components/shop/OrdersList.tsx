import { useState } from 'react';
import useGetMyOrders from '../../hooks/useGetMyOrders';
import useRefundOrder from '../../hooks/useRefundOrder';
import { OrderItem } from '../../types/Shop';
import { formatMoney } from '../../utils/formatPrice';

export default function OrdersList() {
  const orders = useGetMyOrders();
  const refund = useRefundOrder();
  const [confirming, setConfirming] = useState<string | null>(null);

  const items: OrderItem[] = orders.data?.data || [];

  const handleRefund = (orderId: string) => {
    refund.mutate(orderId, { onSettled: () => setConfirming(null) });
  };

  if (orders.isPending) {
    return <div className="empty-state">Loading orders...</div>;
  }

  if (items.length === 0) {
    return <div className="empty-state">No orders yet</div>;
  }

  return (
    <ul className="orders">
      {items.map((order) => (
        <li key={order.orderId} className="orders__item">
          <div className="orders__main">
            <span className="orders__title">
              {order.isWalletTopUp
                ? 'Wallet top-up'
                : order.gameTitle || 'Game'}
            </span>
            <span className="orders__meta">
              {new Date(order.createdAt).toLocaleString()} -{' '}
              {order.paidWithStripe ? 'Stripe' : 'Wallet'}
            </span>
          </div>
          <span className="orders__amount">
            {formatMoney(order.amount, order.currency)}
          </span>
          <span
            className={`orders__status orders__status--${order.status.toLowerCase()}`}
          >
            {order.status}
          </span>
          <div className="orders__actions">
            {order.canRefund &&
              (confirming === order.orderId ? (
                <>
                  <button
                    className="btn-small"
                    onClick={() => handleRefund(order.orderId)}
                    disabled={refund.status === 'pending'}
                  >
                    Confirm
                  </button>
                  <button
                    className="btn-small"
                    onClick={() => setConfirming(null)}
                    disabled={refund.status === 'pending'}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  className="btn-small"
                  onClick={() => setConfirming(order.orderId)}
                >
                  Refund
                </button>
              ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
