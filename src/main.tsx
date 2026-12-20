import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './css/main.scss';
import App from './App.tsx';
import Home from './pages/Home.tsx';
import Register from './pages/Register.tsx';
import Login from './pages/Login.tsx';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GlobalStyles, StyledEngineProvider } from '@mui/material';
import EmailConfirmation from './pages/EmailConfirmation.tsx';
import RegistrationSuccessful from './pages/RegistrationSuccessful.tsx';
import Logout from './pages/Logout.tsx';
import Dashboard from './pages/Dashboard.tsx';
import ChangeData from './pages/Profile.tsx';
import NotFound from './pages/404.tsx';
import Game from './pages/Game.tsx';
import Orders from './pages/Orders.tsx';
import PaymentSuccess from './pages/PaymentSuccess.tsx';
import PaymentCancelled from './pages/PaymentCancelled.tsx';
import GithubLoginCallback from './pages/GithubLoginCallback.tsx';
import { GoogleOAuthProvider } from '@react-oauth/google';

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
    path: '/login/github/callback',
    element: <GithubLoginCallback />,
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
    <StyledEngineProvider enableCssLayer>
      <GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
      <QueryClientProvider client={queryClient}>
        <GoogleOAuthProvider clientId="670247110435-0mb7onkrv32rt6igepafkko2kvuukthj.apps.googleusercontent.com">
          <RouterProvider router={router} />
        </GoogleOAuthProvider>
      </QueryClientProvider>
    </StyledEngineProvider>
  </StrictMode>,
);
