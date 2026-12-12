import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Code2, Eye, EyeOff, Store, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import PublicContact from '../components/PublicContact';
import BrandLogo from '../components/BrandLogo';
import AnimatedAuthBackground from '../components/AnimatedAuthBackground';

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  role: z.enum(['developer', 'merchant']),
});

const roleHome = {
  superadmin: '/admin',
  admin: '/admin',
  developer: '/developers',
  merchant: '/comerciante',
};

export default function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
      role: 'developer',
    },
  });

  async function onSubmit(values) {
    setError('');
    try {
      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: values,
      });
      setSession(result.data.access_token, result.data.user);
      const resolvedRole = result.data.user.role || values.role;
      navigate(roleHome[resolvedRole] || '/developers');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-navy text-white">
      <AnimatedAuthBackground />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-12 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <BrandLogo size={64} className="text-3xl md:text-4xl" />
          <p className="mt-5 max-w-md text-lg text-brand-light/90">
            Simplificando pagamentos, conectando negócios.
          </p>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70">
            Gateway de Pagamentos Online (GPO) para Angola. Integre uma única API e aceite
            múltiplos métodos de pagamento nas suas aplicações, lojas e plataformas digitais.
          </p>

          <ul className="mt-8 max-w-lg space-y-4 text-sm text-white/75">
            <li className="flex gap-3">
              <Code2 className="mt-0.5 shrink-0 text-brand-light" size={18} />
              <span>
                <strong className="text-white">Para desenvolvedores:</strong> crie aplicações,
                gere chaves de API, configure webhooks e teste no ambiente sandbox sem
                movimentar dinheiro real.
              </span>
            </li>
            <li className="flex gap-3">
              <Store className="mt-0.5 shrink-0 text-brand-light" size={18} />
              <span>
                <strong className="text-white">Para empresas:</strong> acompanhe pagamentos em
                AOA, comissões, reembolsos e relatórios num painel único.
              </span>
            </li>
            <li className="flex gap-3">
              <ShieldCheck className="mt-0.5 shrink-0 text-brand-light" size={18} />
              <span>
                <strong className="text-white">Checkout hospedado:</strong> página de pagamento
                segura, pronta a usar, sem armazenar dados completos de cartão.
              </span>
            </li>
          </ul>

          <PublicContact className="mt-10" />
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-10 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md md:p-8 lg:mt-0"
        >
          <h1 className="font-display text-xl font-semibold">Entrar na plataforma</h1>
          <p className="text-sm text-white/60">
            Ainda não tem conta?{' '}
            <Link to="/signup" className="text-brand-light underline-offset-2 hover:underline">
              Criar conta
            </Link>
          </p>

          <label className="block space-y-1.5 text-sm">
            <span>Email</span>
            <input
              type="email"
              className="w-full rounded-lg border border-white/15 bg-navy/40 px-3 py-2.5 outline-none ring-brand focus:ring-2"
              {...register('email')}
            />
            {errors.email ? <span className="text-red-300">{errors.email.message}</span> : null}
          </label>

          <div className="space-y-1.5 text-sm">
            <label htmlFor="login-password">Palavra-passe</label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="w-full rounded-lg border border-white/15 bg-navy/40 px-3 py-2.5 pr-11 outline-none ring-brand focus:ring-2"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-white/60 transition hover:text-white"
                aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password ? <span className="text-red-300">{errors.password.message}</span> : null}
          </div>

          <label className="block space-y-1.5 text-sm">
            <span>Área de acesso</span>
            <select
              className="w-full rounded-lg border border-white/15 bg-navy/40 px-3 py-2.5 outline-none ring-brand focus:ring-2"
              {...register('role')}
            >
              <option value="developer">Portal do desenvolvedor</option>
              <option value="merchant">Painel do comerciante</option>
            </select>
          </label>

          {error ? <p className="text-sm text-red-300">{error}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-brand px-4 py-2.5 font-medium text-white transition hover:bg-brand/90 disabled:opacity-60"
          >
            {isSubmitting ? 'A autenticar…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
