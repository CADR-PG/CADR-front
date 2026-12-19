import NavBar from '../components/NavBar';
import SnackbarProvider from '../components/SnackbarProvider';
import OrdersList from '../components/shop/OrdersList';
import useAuth from '../hooks/useAuth';

export default function Orders() {
  useAuth();

  return (
    <div className="container">
      <NavBar />
      <section className="l-section l-section--orders">
        <h1 className="orders-page__title">My orders</h1>
        <OrdersList />
      </section>
      <SnackbarProvider />
    </div>
  );
}
