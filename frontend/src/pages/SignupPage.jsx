import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import PublicContact from '../components/PublicContact';
import BrandLogo from '../components/BrandLogo';
import AnimatedAuthBackground from '../components/AnimatedAuthBackground';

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

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-10 px-4 py-12 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <BrandLogo size={56} className="text-2xl md:text-3xl" />
          <p className="mt-4 max-w-md text-brand-light/90">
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
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="w-full space-y-4 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md md:p-8"
        >
          <div>
            <p className="font-display text-2xl font-semibold">Criar conta</p>
            <p className="mt-1 text-sm text-white/60">
              Já tem conta?{' '}
              <Link to="/login" className="text-brand-light hover:underline">
                Entrar
              </Link>
            </p>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span>Nome</span>
            <input
              className="w-full rounded-lg border border-white/15 bg-navy/40 px-3 py-2.5 outline-none ring-brand focus:ring-2"
              {...register('fullName')}
            />
            {errors.fullName ? <span className="text-red-300">{errors.fullName.message}</span> : null}
          </label>

          <label className="block space-y-1.5 text-sm">
            <span>Email</span>
            <input
              type="email"
              className="w-full rounded-lg border border-white/15 bg-navy/40 px-3 py-2.5 outline-none ring-brand focus:ring-2"
              {...register('email')}
            />
            {errors.email ? <span className="text-red-300">{errors.email.message}</span> : null}
          </label>

          <label className="block space-y-1.5 text-sm">
            <span>Palavra-passe</span>
            <input
              type="password"
              className="w-full rounded-lg border border-white/15 bg-navy/40 px-3 py-2.5 outline-none ring-brand focus:ring-2"
              {...register('password')}
            />
            {errors.password ? <span className="text-red-300">{errors.password.message}</span> : null}
          </label>

          <label className="block space-y-1.5 text-sm">
            <span>Tipo de conta</span>
            <select
              className="w-full rounded-lg border border-white/15 bg-navy/40 px-3 py-2.5 outline-none ring-brand focus:ring-2"
              {...register('role')}
            >
              <option value="developer">Desenvolvedor de software</option>
              <option value="merchant">Empresa / comerciante</option>
            </select>
          </label>

          {error ? <p className="text-sm text-red-300">{error}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-brand px-4 py-2.5 font-medium text-white hover:bg-brand/90 disabled:opacity-60"
          >
            {isSubmitting ? 'A criar…' : 'Criar conta'}
          </button>
        </form>
      </div>
    </div>
  );
}
