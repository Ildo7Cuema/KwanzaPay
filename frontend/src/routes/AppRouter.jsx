import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AppShell from '../layouts/AppShell';
import ProtectedRoute from '../components/ProtectedRoute';
import SubscriptionGate from '../components/SubscriptionGate';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import AdminDashboard from '../modules/admin/AdminDashboard';
import ApplicationsPage from '../modules/developers/ApplicationsPage';
import ApplicationDetailPage from '../modules/developers/ApplicationDetailPage';
import MerchantDashboard from '../modules/merchants/MerchantDashboard';
import CheckoutDemo from '../modules/checkout/CheckoutDemo';
import PaymentCheckoutPage from '../modules/checkout/PaymentCheckoutPage';
import DocsPage from '../modules/docs/DocsPage';
import SubscriptionPage from '../modules/subscriptions/SubscriptionPage';
import ProfilePage from '../modules/profile/ProfilePage';
import InvoicePage from '../modules/profile/InvoicePage';

function SubscribedOutlet() {
  return (
    <SubscriptionGate>
      <Outlet />
    </SubscriptionGate>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/pay/:paymentId" element={<PaymentCheckoutPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="assinatura" element={<SubscriptionPage />} />
          <Route path="perfil" element={<ProfilePage />} />
          <Route path="perfil/faturas/:id" element={<InvoicePage />} />
          <Route path="docs" element={<DocsPage />} />
          <Route element={<SubscribedOutlet />}>
            <Route index element={<Navigate to="/developers" replace />} />
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="developers" element={<ApplicationsPage />} />
            <Route path="developers/applications/:id" element={<ApplicationDetailPage />} />
            <Route path="comerciante" element={<MerchantDashboard />} />
            <Route path="merchant" element={<Navigate to="/comerciante" replace />} />
            <Route path="checkout/demo" element={<CheckoutDemo />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
