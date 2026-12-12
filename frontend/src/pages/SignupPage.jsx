import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { UserRound, Mail, Lock, LayoutGrid, Eye, EyeOff, UserPlus } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import PublicContact from '../components/PublicContact';
import BrandLogo from '../components/BrandLogo';
import AnimatedAuthBackground from '../components/AnimatedAuthBackground';
import FormField from '../components/FormField';
import Button from '../components/Button';

const schema = z.object({
  fullName: z.string().min(2, 'Indique o nome'),
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  role: z.enum(['developer', 'merchant']),
});

export default function SignupPage() {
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
      fullName: '',
      email: '',
      password: '',
      role: 'developer',
    },
  });

  async function onSubmit(values) {
    setError('');
    try {
      const result = await apiRequest('/auth/signup', {
        method: 'POST',
        body: values,
      });
      setSession(result.data.access_token, result.data.user);
      navigate('/assinatura');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-navy text-white">
      <AnimatedAuthBackground />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 md:py-8">
        <header className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur-xl md:px-4">
          <BrandLogo variant="full" size={80} />
          <p className="hidden text-xs font-medium uppercase tracking-widest text-white/55 sm:block">
            Criar conta
          </p>
        </header>

        <div className="grid flex-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-md md:p-8">
            <p className="text-lg text-brand-light/90 md:text-xl">
              Uma API. Vários métodos de pagamento. Feito para Angola.
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
              Se desenvolve software, use o KwanzaPay como gateway de pagamentos online (GPO):
              integre uma vez e ofereça pagamentos digitais aos seus clientes sem construir
              ligações individuais a cada provedor financeiro.
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
              Se gere um negócio, acompanhe transacções, volume em AOA e o desempenho das suas
              aplicações num único painel.
            </p>

            <PublicContact className="mt-8" />
          </section>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="w-full space-y-4 rounded-3xl border border-white/10 bg-navy/60 p-6 shadow-2xl backdrop-blur-xl md:p-8"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                Começar agora
              </p>
              <p className="mt-2 font-display text-2xl font-semibold tracking-tight">Criar conta</p>
              <p className="mt-2 text-sm text-white/60">
                Já tem conta?{' '}
                <Link to="/login" className="text-brand-light hover:underline">
                  Entrar
                </Link>
              </p>
            </div>

            <FormField
              tone="dark"
              label="Nome"
              icon={UserRound}
              placeholder="ex.: Ana Silva"
              autoComplete="name"
              error={errors.fullName?.message}
              {...register('fullName')}
            />

            <FormField
              tone="dark"
              label="Email"
              type="email"
              icon={Mail}
              placeholder="ex.: nome@empresa.co.ao"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <FormField
              tone="dark"
              label="Palavra-passe"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              placeholder="Mínimo 8 caracteres"
              autoComplete="new-password"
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
              label="Tipo de conta"
              icon={LayoutGrid}
              {...register('role')}
            >
              <option value="developer">Desenvolvedor de software</option>
              <option value="merchant">Empresa / comerciante</option>
            </FormField>

            {error ? <p className="text-sm text-red-300">{error}</p> : null}

            <Button
              type="submit"
              variant="auth"
              icon={UserPlus}
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'A criar…' : 'Criar conta'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
