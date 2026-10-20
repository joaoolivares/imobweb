'use client';

import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const showroomImage =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBURdLlqVVknMNL5HP8kqgj7k3Dcp3H2zUr7_eWzmF0u3WlU7mMjW2POPrBmLeLkeLtD4QBvsXxiUVwhepPhTbxtABne-zH2W5kg8v1LYNcOshGPErGk9HtHFtQtYZxy7uagMPtONSj-rXydImkzQP7ez1-ZUBhZwTzo7x9swdMvf9M3tspoXb8np2j-N_H3YLUWP2nNi0DNXwvaSYLmtMr0Qt3HfWK17XBwQjInk1Kcv7WmiaqihX5mQ';

export default function LoginPage() {
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showError, setShowError] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowError(false);

    try {
      await login(email, password);
    } catch {
      setShowError(true);
    }
  };

  return (
    <main className="min-h-dvh w-full bg-[#f7f9fb] font-sans text-[#191c1e]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <section className="flex min-h-dvh w-full flex-col overflow-hidden bg-white lg:flex-row">
        <div className="relative flex min-h-64 flex-col justify-between overflow-hidden bg-[#263b3b] sm:min-h-80 lg:min-h-dvh lg:w-[56%]">
          <div
            role="img"
            aria-label="Carro esportivo vermelho em uma estrada entre montanhas"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${showroomImage}")` }}
          ></div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/55" />

          <div className="relative z-10 p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/90 px-3.5 py-2.5 shadow-sm backdrop-blur-md">
              <span className="grid size-7 place-items-center rounded-lg bg-[#dc2626] text-white">
                <span className="text-sm font-bold">R</span>
              </span>
              <span className="font-semibold text-[#191c1e]">RevendaWebCar</span>
            </div>
          </div>

          <div className="relative z-10 p-6 sm:p-8">
            <div className="inline-flex items-center gap-3 rounded-xl bg-white/90 px-4 py-3 text-[#191c1e] shadow-lg backdrop-blur-md">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#dc2626] opacity-50" />
                <span className="relative inline-flex size-2.5 rounded-full bg-[#b70011]" />
              </span>
              <span className="flex flex-col">
                <span className="text-xs font-semibold">Showroom conectado</span>
                <span className="text-[11px] text-[#51596f]">Gestão e inteligência automotiva</span>
              </span>
            </div>
          </div>

          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -right-px -top-1 z-20 hidden h-[calc(100%+8px)] w-32 fill-white lg:block xl:w-36"
            preserveAspectRatio="none"
            viewBox="0 0 144 800"
          >
            <path d="M144 0v800c-34-80-114-120-126-280C6 360 115 240 102 120 92 20 120 0 144 0Z" />
          </svg>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px left-0 z-20 h-10 w-full fill-white lg:hidden"
            preserveAspectRatio="none"
            viewBox="0 0 400 48"
          >
            <path d="M0 48h400V12C300 40 160 0 0 28Z" />
          </svg>
        </div>

        <div className="flex w-full flex-col justify-between bg-white px-6 py-7 sm:px-10 sm:py-9 lg:min-h-dvh lg:w-[44%] lg:px-12 lg:py-10 xl:px-14">
          <div className="my-auto py-3">
            <div className="mb-7">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#b70011]">
                Portal do lojista
              </span>
              <h1 className="mt-1 text-[30px] font-bold leading-tight text-[#191c1e] [font-family:'Space_Grotesk',sans-serif] sm:text-[34px]">
                Bem-vindo de volta
              </h1>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#51596f]">
                Acesse sua conta para gerenciar seu estoque e propostas em tempo real.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#51596f]">
                  <Mail aria-hidden="true" className="size-4" />
                  E-mail ou usuário
                </label>
                <div className="rounded-xl bg-[#f2f4f6] px-4 transition-colors focus-within:bg-white focus-within:ring-2 focus-within:ring-[#dc2626]/20">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="ex: contato@revenda.com.br"
                    required
                    autoFocus
                    className="h-12 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#51596f]">
                  <LockKeyhole aria-hidden="true" className="size-4" />
                  Senha
                </label>
                <div className="flex items-center rounded-xl bg-[#f2f4f6] px-4 transition-colors focus-within:bg-white focus-within:ring-2 focus-within:ring-[#dc2626]/20">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Digite sua senha"
                    required
                    className="h-12 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="ml-3 grid size-8 shrink-0 place-items-center rounded-md text-[#51596f] transition-colors hover:bg-black/5 hover:text-[#191c1e]"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {showError && error && (
                <p role="alert" className="rounded-lg border border-[#f3c5c5] bg-[#fff4f3] px-3 py-2.5 text-sm text-[#93000b]">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full gap-2 rounded-xl bg-[#dc2626] py-3.5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(220,38,38,0.24)] transition-all hover:-translate-y-0.5 hover:bg-[#b70011] hover:shadow-[0_12px_22px_rgba(220,38,38,0.28)]"
              >
                {loading ? 'Entrando...' : 'Entrar na plataforma'}
                {!loading && <ArrowRight aria-hidden="true" className="size-4" />}
              </Button>
            </form>

            <div className="mt-7 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-[#e6e8ea]" />
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#6b7280]">Acesso seguro</span>
              <span className="h-px flex-1 bg-[#e6e8ea]" />
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-2 border-t border-[#e6e8ea] pt-4 text-[11px] text-[#51596f] sm:flex-row">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="size-3.5 text-[#b70011]" />
              Ambiente protegido
            </span>
            <span>RevendaWebCar · Gestão de veículos</span>
          </div>
        </div>
      </section>
    </main>
  );
}