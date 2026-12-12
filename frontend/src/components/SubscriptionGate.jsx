import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../stores/authStore';

const ALLOWED_WITHOUT_SUB = ['/assinatura', '/docs', '/admin', '/perfil'];

/**
 * Freemium: Starter é provisionado automaticamente.
 * O gate só redirecciona se a API insistir em SUBSCRIPTION_REQUIRED
 * (caso raro sem fallback).
 */
export default function SubscriptionGate({ children }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();

  const statusQuery = useQuery({
    queryKey: ['subscription-me'],
    queryFn: async () => (await apiRequest('/subscriptions/me', { token })).data,
    enabled: Boolean(token),
    staleTime: 30_000,
    retry: false,
  });

  const path = location.pathname;
  const allowed = ALLOWED_WITHOUT_SUB.some(
    (p) => path === p || path.startsWith(`${p}/`),
  );

  if (allowed) {
    return children;
  }

  if (statusQuery.isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-navy/60 dark:text-white/60">
        A verificar plano…
      </div>
    );
  }

  // Freemium: erro de rede/schema não deve bloquear o produto.
  if (statusQuery.isError) {
    return children;
  }

  const status = statusQuery.data;
  if (status && status.required && !status.has_active_subscription) {
    return <Navigate to="/assinatura" replace state={{ from: location }} />;
  }

  return children;
}
