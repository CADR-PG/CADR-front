import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './css/main.scss';
import App from './App.tsx';
import Home from './pages/Home.tsx';
import Register from './pages/Register.tsx';
import Login from './pages/Login.tsx';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import EmailConfirmation from './pages/EmailConfirmation.tsx';
import RegistrationSuccessful from './pages/RegistrationSuccessful.tsx';
import Logout from './pages/Logout.tsx';
import Dashboard from './pages/Dashboard.tsx';
import ChangeData from './pages/Profile.tsx';
import UserLocationMap from './pages/UserLocationMap.tsx';
import NotFound from './pages/404.tsx';
import Game from './pages/Game.tsx';
import Orders from './pages/Orders.tsx';
import PaymentSuccess from './pages/PaymentSuccess.tsx';
import PaymentCancelled from './pages/PaymentCancelled.tsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Home />,
  },
  {
    path: '/editor/:uuid',
    element: <App />,
  },
  {
    path: '/game/:gameId',
    element: <Game />,
  },
  {
    path: '/register',
    element: <Register />,
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/email-confirmation',
    element: <EmailConfirmation />,
  },
  {
    path: '/registration-successful',
    element: <RegistrationSuccessful />,
  },
  {
    path: '/logout',
    element: <Logout />,
  },
  {
    path: '/change-data',
    element: <ChangeData />,
  },
  {
    path: '/dashboard',
    element: <Dashboard />,
  },
  {
    path: '/map',
    element: <UserLocationMap />,
  },
  {
    path: '/orders',
    element: <Orders />,
  },
  {
    path: '/payment/success',
    element: <PaymentSuccess />,
  },
  {
    path: '/payment/cancelled',
    element: <PaymentCancelled />,
  },
  {
    path: '*',
    element: <NotFound />,
  },
]);

const queryClient = new QueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
