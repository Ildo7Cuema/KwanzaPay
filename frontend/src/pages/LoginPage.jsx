import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Code2, Eye, EyeOff, Store, ShieldCheck, Mail, Lock, LayoutGrid, LogIn } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import PublicContact from '../components/PublicContact';
import BrandLogo from '../components/BrandLogo';
import AnimatedAuthBackground from '../components/AnimatedAuthBackground';
import FormField from '../components/FormField';
import Button from '../components/Button';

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

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 md:py-8">
        <header className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur-xl md:px-4">
          <BrandLogo variant="full" size={80} />
          <p className="hidden text-xs font-medium uppercase tracking-widest text-white/55 sm:block">
            Angola - GPO
          </p>
        </header>

        <div className="grid flex-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-md md:p-8">
            <p className="text-lg text-brand-light/90 md:text-xl">
              Simplificando pagamentos, conectando negócios.
            </p>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70">
              Gateway de Pagamentos Online (GPO) para Angola. Integre uma única API e aceite
              múltiplos métodos de pagamento nas suas aplicações, lojas e plataformas digitais.
            </p>

            <ul className="mt-8 max-w-lg space-y-4 text-sm text-white/75">
              <li className="flex gap-3">
                <Code2 className="mt-0.5 shrink-0 text-amber-300" size={18} />
                <span>
                  <strong className="text-white">Para desenvolvedores:</strong> crie aplicações,
                  gere chaves de API, configure webhooks e teste no ambiente sandbox sem
                  movimentar dinheiro real.
                </span>
              </li>
              <li className="flex gap-3">
                <Store className="mt-0.5 shrink-0 text-amber-300" size={18} />
                <span>
                  <strong className="text-white">Para empresas:</strong> acompanhe pagamentos em
                  AOA, comissões, reembolsos e relatórios num painel único.
                </span>
              </li>
              <li className="flex gap-3">
                <ShieldCheck className="mt-0.5 shrink-0 text-amber-300" size={18} />
                <span>
                  <strong className="text-white">Checkout hospedado:</strong> página de pagamento
                  segura, pronta a usar, sem armazenar dados completos de cartão.
                </span>
              </li>
            </ul>

            <PublicContact className="mt-10" />
          </section>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4 rounded-3xl border border-white/10 bg-navy/60 p-6 shadow-2xl backdrop-blur-xl md:p-8"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                Acesso seguro
              </p>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">
                Entrar na plataforma
              </h1>
              <p className="mt-2 text-sm text-white/60">
                Ainda não tem conta?{' '}
                <Link to="/signup" className="text-brand-light underline-offset-2 hover:underline">
                  Criar conta
                </Link>
              </p>
            </div>

            <FormField
              tone="dark"
              label="Email"
              type="email"
              autoComplete="email"
              icon={Mail}
              placeholder="ex.: nome@empresa.co.ao"
              error={errors.email?.message}
              {...register('email')}
            />

            <FormField
              tone="dark"
              id="login-password"
              label="Palavra-passe"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              icon={Lock}
              placeholder="Mínimo 8 caracteres"
              error={errors.password?.message}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="rounded-lg p-2 text-white/60 transition hover:text-white"
                  aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              }
              {...register('password')}
            />

            <FormField
              tone="dark"
              as="select"
              label="Área de acesso"
              icon={LayoutGrid}
              {...register('role')}
            >
              <option value="developer">Portal do desenvolvedor</option>
              <option value="merchant">Painel do comerciante</option>
            </FormField>

            {error ? <p className="text-sm text-red-300">{error}</p> : null}

            <Button
              type="submit"
              variant="auth"
              icon={LogIn}
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'A autenticar...' : 'Entrar'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
