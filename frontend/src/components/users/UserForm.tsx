'use client';

import { useMemo, useState } from 'react';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { Role } from '@/lib/role';
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Gavel,
  Info,
  Lock,
  Mail,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Store,
  User,
  UserCheck,
  X,
} from 'lucide-react';

export interface UserFormData {
  email: string;
  password?: string;
  name: string;
  role: string;
  isActive?: boolean;
}

interface UserFormProps {
  onSubmit: (data: UserFormData) => Promise<void>;
  initialData?: Partial<UserFormData>;
  isEditing?: boolean;
  userId?: string;
}

interface RoleConfig {
  badge: string;
  badgeClass: string;
  tier: string;
  pillIcon: typeof Shield;
  pillSub: string;
  desc: string;
  items: Array<{ label: string; sub: string; active: boolean }>;
}

const ROLE_CONFIGS: Record<string, RoleConfig> = {
  [Role.OWNER]: {
    badge: 'OWNER (Administrador Geral)',
    badgeClass: 'bg-[#ffdad6] text-[#410002] border border-[#ffb4ab]',
    tier: 'Tier 1 • Acesso Raiz',
    pillIcon: ShieldAlert,
    pillSub: 'Irrestrito',
    desc: 'O perfil OWNER possui autorização plena em todos os módulos, relatórios contábeis, gestão de comissões, configurações de gateway e exclusão de inventário.',
    items: [
      { label: 'Controle Total de Estoque & Publicação', sub: 'Adição, alteração de preço, baixa por venda e remoção de veículos.', active: true },
      { label: 'Gestão de Propostas, CRM & Negociações', sub: 'Visualização irrestrita de todos os atendimentos da loja.', active: true },
      { label: 'Relatórios Financeiros & Faturamento', sub: 'Margem de lucro bruta, DRE gerencial e métricas de comissão.', active: true },
      { label: 'Integrações de Marketplaces', sub: 'Sincronização com Webmotors, iCarros, OLX Autos e Mercado Livre.', active: true },
      { label: 'Gerenciamento de Usuários e Permissões', sub: 'Criar, bloquear e redefinir credenciais de novos colaboradores.', active: true },
      { label: 'Configurações da Revenda & Filiais', sub: 'Edição de dados fiscais, contratos digitais e logotipo da empresa.', active: true },
    ],
  },
  [Role.MANAGER]: {
    badge: 'MANAGER (Gerente de Loja)',
    badgeClass: 'bg-purple-100 text-purple-900 border border-purple-200',
    tier: 'Tier 2 • Supervisão Tática',
    pillIcon: ShieldCheck,
    pillSub: 'Supervisão',
    desc: 'Supervisão tática da concessionária com controle operacional completo, aprovação de descontos e monitoramento do pipeline de vendas.',
    items: [
      { label: 'Controle Total de Estoque & Publicação', sub: 'Adição, alteração de preço, baixa por venda e remoção de veículos.', active: true },
      { label: 'Gestão de Propostas, CRM & Negociações', sub: 'Aprovação de margens de desconto e redistribuição de leads.', active: true },
      { label: 'Relatórios de Desempenho e Metas', sub: 'Acompanhamento do volume de vendas e metas individuais de vendedores.', active: true },
      { label: 'Integrações de Marketplaces', sub: 'Sincronização com portais e canais de anúncios parceiros.', active: true },
      { label: 'Gerenciamento de Vendedores da Unidade', sub: 'Atribuição de metas e turnos de atendimento.', active: true },
      { label: 'Dados Contábeis & Fiscais Globais', sub: 'Bloqueado por padrão (exclusivo OWNER).', active: false },
    ],
  },
  [Role.SELLER]: {
    badge: 'SELLER (Consultor Comercial)',
    badgeClass: 'bg-amber-100 text-amber-900 border border-amber-200',
    tier: 'Tier 3 • Vendas & CRM',
    pillIcon: Store,
    pillSub: 'Vendas/CRM',
    desc: 'Foco exclusivo na conversão de leads, follow-up, elaboração de propostas comerciais e cadastro ágil de novos veículos recebidos na troca.',
    items: [
      { label: 'Consulta & Cadastro de Estoque', sub: 'Apenas veículos disponíveis e inclusão com fotos para avaliação.', active: true },
      { label: 'Gestão de Leads & Propostas Próprias', sub: 'Atendimento via WhatsApp integrado e simulações de financiamento.', active: true },
      { label: 'Emissão de Pré-Contratos de Venda', sub: 'Geração do termo de reserva para assinatura do comprador.', active: true },
      { label: 'Relatórios Financeiros e Lucratividade', sub: 'Acesso restrito (apenas própria comissão calculada).', active: false },
      { label: 'Marketplaces e Publicações Globais', sub: 'Sem permissão para alterar anúncios nos portais.', active: false },
      { label: 'Acesso a Configurações da Empresa', sub: 'Acesso totalmente bloqueado.', active: false },
    ],
  },
  [Role.ADMIN]: {
    badge: 'ADMIN (Administrador da Plataforma)',
    badgeClass: 'bg-blue-100 text-blue-900 border border-blue-200',
    tier: 'Tier 1 • Suporte Administrativo',
    pillIcon: Shield,
    pillSub: 'Operações',
    desc: 'Administração operacional da plataforma com permissões avançadas de cadastro, suporte a estoques e gestão de times.',
    items: [
      { label: 'Controle de Estoque & Publicação', sub: 'Operação padrão de inventário da loja.', active: true },
      { label: 'Gestão de Leads & Propostas', sub: 'Visualização e suporte a atendimentos.', active: true },
      { label: 'Relatórios Operacionais', sub: 'Métricas gerais de operação e vendas.', active: true },
      { label: 'Integrações de Marketplaces', sub: 'Monitoramento do status de sincronização.', active: true },
      { label: 'Gerenciamento de Usuários', sub: 'Criação e edição de colaboradores.', active: true },
      { label: 'Configurações de Alta Sensibilidade', sub: 'Restrito conforme governança da revenda.', active: false },
    ],
  },
};

function calculatePasswordStrength(pass: string): {
  score: number;
  label: string;
  hasLength: boolean;
  hasMixed: boolean;
  hasSymbolsOrNumbers: boolean;
} {
  const hasLength = pass.length >= 8;
  const hasMixed = /[a-z]/.test(pass) && /[A-Z]/.test(pass);
  const hasSymbolsOrNumbers = /[0-9!@#$%^&*(),.?":{}|<>]/.test(pass);

  let score = 0;
  if (pass.length > 0) score += 20;
  if (hasLength) score += 30;
  if (pass.length >= 12) score += 20;
  if (hasMixed) score += 15;
  if (hasSymbolsOrNumbers) score += 15;

  let label = 'Fraca';
  if (score >= 80) label = 'Forte';
  else if (score >= 50) label = 'Média';

  return { score: Math.min(score, 100), label, hasLength, hasMixed, hasSymbolsOrNumbers };
}

export function UserForm({ onSubmit, initialData, isEditing = false }: UserFormProps) {
  const { user, merchants } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: initialData?.name ?? '',
    email: initialData?.email ?? '',
    password: '',
    confirmPassword: '',
    role: initialData?.role ?? Role.SELLER,
    isActive: initialData?.isActive ?? true,
    branch: 'matriz',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Security checkboxes
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [require2FA, setRequire2FA] = useState(true);
  const [forcePasswordChange, setForcePasswordChange] = useState(true);

  const isOwnerOrAdmin = user?.role === Role.OWNER || user?.role === Role.ADMIN;

  const roleOptions = useMemo(() => {
    return Object.values(Role).filter(
      r => user?.role === Role.OWNER || (r !== Role.OWNER && r !== Role.ADMIN)
    );
  }, [user]);

  const strength = useMemo(
    () => calculatePasswordStrength(formData.password),
    [formData.password]
  );

  const currentRoleConfig = ROLE_CONFIGS[formData.role] ?? ROLE_CONFIGS[Role.SELLER];

  const emailHasDomain = formData.email.includes('@') && formData.email.includes('.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isEditing && !formData.password) {
      setError('A senha é obrigatória para novos usuários.');
      return;
    }

    if (formData.password && formData.password !== formData.confirmPassword) {
      setError('As senhas não conferem. Verifique a confirmação digitada.');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password || undefined,
        role: formData.role,
        isActive: formData.isActive,
      });
      if (!isEditing) {
        setFormData({
          name: '',
          email: '',
          password: '',
          confirmPassword: '',
          role: Role.SELLER,
          isActive: true,
          branch: 'matriz',
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar usuário.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        'revendawebcar_user_draft',
        JSON.stringify({
          name: formData.name,
          email: formData.email,
          role: formData.role,
          branch: formData.branch,
          savedAt: new Date().toISOString(),
        })
      );
      alert('Rascunho salvo no navegador.');
    } catch {
      alert('Não foi possível salvar o rascunho.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Main Form Container (7 Cols ~ 60%) */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        {/* Primary Card */}
        <section className="bg-white rounded-xl p-6 lg:p-8 border border-[#e0e3e5] shadow-sm flex flex-col gap-6 relative overflow-hidden">
          {/* Visual Accent Corner Glow */}
          <div className="absolute -top-16 -right-16 w-36 h-36 bg-[#dc2626]/5 rounded-full blur-2xl pointer-events-none"></div>

          {/* Card Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[#eceef0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#b70011]/10 flex items-center justify-center text-[#b70011]">
                <UserCheck className="size-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
                  Dados de Cadastro & Credenciais
                </h2>
                <p className="text-xs text-[#5c403c]">
                  Informações essenciais para autenticação e vínculo de equipe
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6e8ea] text-[#191c1e] uppercase tracking-wider">
              {isEditing ? 'Edição' : 'Passo 1 de 2'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Field: Nome Completo */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="userName"
                  className="text-sm font-semibold text-[#191c1e] flex items-center gap-1"
                >
                  Nome Completo <span className="text-[#b70011] font-bold">*</span>
                </label>
                <span className="text-xs text-[#5c403c] hidden sm:inline">
                  Nome visível em relatórios e propostas
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5c403c]">
                  <User className="size-4" />
                </div>
                <input
                  id="userName"
                  name="name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: João Silva"
                  className="w-full pl-11 pr-4 py-2.5 bg-[#f2f4f6] text-[#191c1e] text-sm rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#dc2626]/20 focus:border-[#b70011] transition-all border border-transparent"
                />
              </div>
            </div>

            {/* Field: E-mail Profissional */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="userEmail"
                  className="text-sm font-semibold text-[#191c1e] flex items-center gap-1"
                >
                  E-mail Profissional <span className="text-[#b70011] font-bold">*</span>
                </label>
                {emailHasDomain ? (
                  <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <BadgeCheck className="size-3.5 text-emerald-600" /> Domínio Válido
                  </span>
                ) : (
                  <span className="text-xs text-[#5c403c]">Domínio corporativo</span>
                )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5c403c]">
                  <Mail className="size-4" />
                </div>
                <input
                  id="userEmail"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="colaborador@empresa.com"
                  className="w-full pl-11 pr-4 py-2.5 bg-[#f2f4f6] text-[#191c1e] text-sm rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#dc2626]/20 focus:border-[#b70011] transition-all border border-transparent"
                />
              </div>
              <p className="text-xs text-[#5c403c] flex items-center gap-1">
                <Info className="size-3.5 text-[#51596f] shrink-0" />
                <span>
                  Este e-mail será utilizado para envio do convite, autenticação e recuperação de credencial.
                </span>
              </p>
            </div>

            {/* Grid Senha e Confirmação */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Senha */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="passwordField"
                  className="text-sm font-semibold text-[#191c1e] flex items-center gap-1"
                >
                  {isEditing ? 'Nova Senha Provisória' : 'Senha Provisória'}{' '}
                  {!isEditing && <span className="text-[#b70011] font-bold">*</span>}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5c403c]">
                    <Lock className="size-4" />
                  </div>
                  <input
                    id="passwordField"
                    type={showPassword ? 'text' : 'password'}
                    required={!isEditing}
                    minLength={6}
                    value={formData.password}
                    onChange={e => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    placeholder={isEditing ? 'Em branco p/ manter' : '••••••••'}
                    className="w-full pl-11 pr-10 py-2.5 bg-[#f2f4f6] text-[#191c1e] text-sm rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#dc2626]/20 focus:border-[#b70011] transition-all border border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#5c403c] hover:text-[#191c1e] transition-colors"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {/* Confirmar Senha */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="confirmPasswordField"
                  className="text-sm font-semibold text-[#191c1e] flex items-center gap-1"
                >
                  Confirmar Senha {!isEditing && <span className="text-[#b70011] font-bold">*</span>}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5c403c]">
                    <Lock className="size-4" />
                  </div>
                  <input
                    id="confirmPasswordField"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required={!isEditing && formData.password.length > 0}
                    value={formData.confirmPassword}
                    onChange={e => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder={isEditing ? 'Confirmar nova senha' : '••••••••'}
                    className="w-full pl-11 pr-10 py-2.5 bg-[#f2f4f6] text-[#191c1e] text-sm rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#dc2626]/20 focus:border-[#b70011] transition-all border border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(p => !p)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#5c403c] hover:text-[#191c1e] transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Password Strength Indicator (shown if password typed) */}
            {formData.password.length > 0 && (
              <div className="bg-[#f2f4f6] p-3.5 rounded-lg flex flex-col gap-2 border border-[#e0e3e5]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#191c1e] flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        strength.score >= 80
                          ? 'bg-emerald-500'
                          : strength.score >= 50
                          ? 'bg-amber-500'
                          : 'bg-[#dc2626]'
                      }`}
                    ></span>
                    Complexidade da Senha:{' '}
                    <span
                      className={
                        strength.score >= 80
                          ? 'text-emerald-700'
                          : strength.score >= 50
                          ? 'text-amber-800'
                          : 'text-[#b70011]'
                      }
                    >
                      {strength.label}
                    </span>
                  </span>
                  <span className="text-xs text-[#5c403c]">{strength.score} / 100</span>
                </div>
                <div className="w-full bg-[#e6e8ea] h-1.5 rounded-full overflow-hidden flex gap-1">
                  <div
                    className={`h-full rounded-full transition-all ${
                      strength.score >= 20 ? 'bg-emerald-500 w-1/4' : 'bg-transparent'
                    }`}
                  ></div>
                  <div
                    className={`h-full rounded-full transition-all ${
                      strength.score >= 50 ? 'bg-emerald-500 w-1/4' : 'bg-transparent'
                    }`}
                  ></div>
                  <div
                    className={`h-full rounded-full transition-all ${
                      strength.score >= 80 ? 'bg-emerald-500 w-1/4' : 'bg-transparent'
                    }`}
                  ></div>
                  <div
                    className={`h-full rounded-full transition-all ${
                      strength.score >= 90 ? 'bg-emerald-500/70 w-1/4' : 'bg-transparent'
                    }`}
                  ></div>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5c403c]">
                  <span
                    className={`flex items-center gap-1 ${
                      strength.hasLength ? 'text-emerald-700 font-semibold' : ''
                    }`}
                  >
                    {strength.hasLength ? '✓' : '•'} 8+ caracteres
                  </span>
                  <span
                    className={`flex items-center gap-1 ${
                      strength.hasMixed ? 'text-emerald-700 font-semibold' : ''
                    }`}
                  >
                    {strength.hasMixed ? '✓' : '•'} Maiúsculas e minúsculas
                  </span>
                  <span
                    className={`flex items-center gap-1 ${
                      strength.hasSymbolsOrNumbers ? 'text-emerald-700 font-semibold' : ''
                    }`}
                  >
                    {strength.hasSymbolsOrNumbers ? '✓' : '•'} Símbolos ou numerais
                  </span>
                </div>
              </div>
            )}

            <div className="h-px bg-[#eceef0] my-1"></div>

            {/* Field: Perfil de Acesso */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="roleSelector"
                  className="text-sm font-semibold text-[#191c1e] flex items-center gap-1"
                >
                  Perfil de Acesso & Atribuição de Funções <span className="text-[#b70011] font-bold">*</span>
                </label>
                {formData.role === Role.OWNER && (
                  <span className="text-[11px] text-[#b70011] font-bold uppercase tracking-wider">
                    Perfil Crítico
                  </span>
                )}
              </div>

              {/* Styled Select Box */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#b70011]">
                  <ShieldCheck className="size-5" />
                </div>
                <select
                  id="roleSelector"
                  value={formData.role}
                  onChange={e => setFormData(prev => ({ ...prev, role: e.target.value as Role }))}
                  className="w-full pl-11 pr-10 py-3 bg-[#f2f4f6] text-[#191c1e] text-sm font-semibold rounded-lg appearance-none focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#dc2626]/20 cursor-pointer transition-all border border-transparent"
                >
                  {roleOptions.map(r => (
                    <option key={r} value={r}>
                      {r === Role.OWNER && 'OWNER — Acesso total irrestrito (Todas as lojas, finanças e usuários)'}
                      {r === Role.MANAGER && 'MANAGER — Gestão de estoque, propostas, relatórios e equipe de vendas'}
                      {r === Role.SELLER && 'SELLER — Atendimento a leads, propostas comerciais e cadastro de veículos'}
                      {r === Role.ADMIN && 'ADMIN — Operação administrativa de estoque e gestão de usuários'}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#5c403c]">
                  <ChevronRight className="size-4 rotate-90" />
                </div>
              </div>

              {/* Role Selector Quick Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {roleOptions.map(r => {
                  const isSelected = formData.role === r;
                  const cfg = ROLE_CONFIGS[r] ?? ROLE_CONFIGS[Role.SELLER];
                  const Icon = cfg.pillIcon;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, role: r }))}
                      className={`flex flex-col items-start p-2.5 rounded-lg text-left transition-all ${
                        isSelected
                          ? 'bg-[#dc2626] text-white shadow-[0_4px_14px_rgba(220,38,38,0.35)]'
                          : 'bg-[#eceef0] text-[#191c1e] hover:bg-[#e0e3e5]'
                      }`}
                    >
                      <span className="text-xs font-bold flex items-center gap-1">
                        <Icon className="size-3.5" /> {r}
                      </span>
                      <span
                        className={`text-[11px] truncate w-full ${
                          isSelected ? 'text-[#fff6f5] opacity-90' : 'text-[#5c403c]'
                        }`}
                      >
                        {cfg.pillSub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Field: Filial / Revenda Vinculada */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="branchSelector"
                className="text-sm font-semibold text-[#191c1e] flex items-center gap-1"
              >
                Filial / Revenda Vinculada <span className="text-[#b70011] font-bold">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5c403c]">
                  <Store className="size-4" />
                </div>
                <select
                  id="branchSelector"
                  value={formData.branch}
                  onChange={e => setFormData(prev => ({ ...prev, branch: e.target.value }))}
                  className="w-full pl-11 pr-10 py-2.5 bg-[#f2f4f6] text-[#191c1e] text-sm rounded-lg appearance-none focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#dc2626]/20 cursor-pointer transition-all border border-transparent"
                >
                  <option value="all">Todas as Lojas & Filiais da Rede (Global)</option>
                  {merchants.length > 0 ? (
                    merchants.map(m => (
                      <option key={m.idSeller} value={m.idSeller}>
                        {m.fantasyName} {m.idSeller === user?.tenantId ? '(Loja Ativa)' : ''}
                      </option>
                    ))
                  ) : (
                    <option value="matriz">Concessionária Matriz — Loja Principal</option>
                  )}
                </select>
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#5c403c]">
                  <ChevronRight className="size-4 rotate-90" />
                </div>
              </div>
            </div>

            {/* Error Feedback */}
            {error && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
                <X className="size-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Actions Footer */}
            <div className="pt-6 mt-2 border-t border-[#eceef0] flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => router.push('/usuarios')}
                className="w-full sm:w-auto px-6 py-3 rounded-lg text-[#5c403c] hover:text-[#191c1e] hover:bg-[#eceef0] transition-colors text-sm font-semibold text-center"
              >
                Cancelar e Descartar
              </button>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {!isEditing && (
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="w-full sm:w-auto px-5 py-3 rounded-lg bg-[#eceef0] text-[#191c1e] hover:bg-[#e0e3e5] transition-colors text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <Save className="size-4" />
                    <span>Salvar Rascunho</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto px-8 py-3 rounded-lg bg-[#dc2626] text-white hover:bg-[#b70011] transition-all text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(220,38,38,0.35)] hover:shadow-lg active:scale-95 disabled:opacity-60"
                >
                  <UserCheck className="size-4" />
                  <span>
                    {loading
                      ? isEditing
                        ? 'Salvando...'
                        : 'Criando...'
                      : isEditing
                      ? 'Salvar Alterações'
                      : 'Criar Usuário'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Active Team Context Strip */}
        <div className="bg-[#f2f4f6] rounded-xl p-4 flex items-center justify-between gap-4 border border-[#e0e3e5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#e0e3e5] flex items-center justify-center text-[#191c1e] font-bold text-sm">
              {isOwnerOrAdmin ? '18/25' : 'Ativo'}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-[#191c1e]">
                Assentos de Usuários da Concessionária
              </span>
              <span className="text-xs text-[#5c403c]">
                Seu plano Professional permite até 25 contas ativas simultâneas.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.push('/settings')}
            className="text-xs text-[#b70011] hover:underline font-bold whitespace-nowrap"
          >
            Gerenciar Assinatura
          </button>
        </div>
      </div>

      {/* Right Side Security & Permissions Column (5 Cols ~ 40%) */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        {/* Role Permission Preview Card */}
        <section className="bg-white rounded-xl p-6 shadow-sm border border-[#e0e3e5] flex flex-col gap-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="text-[#b70011] size-5" />
              <h3 className="text-lg font-bold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
                Resumo do Perfil
              </h3>
            </div>
            <div className={`px-2.5 py-1 rounded-full text-xs font-bold ${currentRoleConfig.badgeClass}`}>
              {currentRoleConfig.badge}
            </div>
          </div>

          <p className="text-xs text-[#5c403c] leading-relaxed">
            {currentRoleConfig.desc}
          </p>

          {/* Permission Matrix List */}
          <div className="flex flex-col gap-3 bg-[#f2f4f6] rounded-xl p-4 border border-[#e0e3e5]">
            {currentRoleConfig.items.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    item.active
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : 'bg-[#e0e3e5] text-[#5c403c]/40'
                  }`}
                >
                  {item.active ? (
                    <Check className="size-3 font-bold" />
                  ) : (
                    <X className="size-3" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span
                    className={`text-xs font-semibold ${
                      item.active ? 'text-[#191c1e]' : 'text-[#5c403c]/60 line-through'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="text-[11px] text-[#5c403c]">{item.sub}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#eceef0]">
            <span className="text-xs text-[#5c403c]">Nível de criticidade:</span>
            <span className="text-xs text-[#b70011] font-bold">{currentRoleConfig.tier}</span>
          </div>
        </section>

        {/* Security Policies & Dispatch Card */}
        <section className="bg-white rounded-xl p-6 shadow-sm border border-[#e0e3e5] flex flex-col gap-5">
          <div className="flex items-center gap-2.5">
            <Gavel className="text-[#ba0035] size-5" />
            <h3 className="text-lg font-bold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
              Segurança & Ativação
            </h3>
          </div>

          <div className="flex flex-col gap-4">
            {/* Switch 1 */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={sendWelcomeEmail}
                onChange={e => setSendWelcomeEmail(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-[#dc2626] focus:ring-[#dc2626] cursor-pointer accent-[#b70011]"
              />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-[#191c1e] group-hover:text-[#b70011] transition-colors">
                  Enviar e-mail de boas-vindas e ativação
                </span>
                <span className="text-[11px] text-[#5c403c]">
                  Envia instruções seguras de primeiro login com token temporário de 24 horas.
                </span>
              </div>
            </label>

            {/* Switch 2 */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={require2FA}
                onChange={e => setRequire2FA(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-[#dc2626] focus:ring-[#dc2626] cursor-pointer accent-[#b70011]"
              />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-[#191c1e] group-hover:text-[#b70011] transition-colors">
                  Exigir Autenticação em Duas Etapas (2FA)
                </span>
                <span className="text-[11px] text-[#5c403c]">
                  Solicita configuração obrigatória via Google Authenticator no primeiro login.
                </span>
              </div>
            </label>

            {/* Switch 3 */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={forcePasswordChange}
                onChange={e => setForcePasswordChange(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-[#dc2626] focus:ring-[#dc2626] cursor-pointer accent-[#b70011]"
              />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-[#191c1e] group-hover:text-[#b70011] transition-colors">
                  Forçar troca de senha no primeiro login
                </span>
                <span className="text-[11px] text-[#5c403c]">
                  Garante que a senha provisória seja substituída imediatamente por uma pessoal.
                </span>
              </div>
            </label>
          </div>

          {/* Compliance & LGPD Notice */}
          <div className="bg-[#f2f4f6] rounded-xl p-4 flex items-start gap-3 border border-[#e0e3e5]">
            <Shield className="text-[#b70011] size-5 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[#191c1e]">
                Políticas de Conformidade LGPD & Auditoria
              </span>
              <p className="text-[11px] text-[#5c403c] leading-relaxed">
                Os registros de auditoria interna monitoram e gravam endereço IP, data/hora e ações de consulta ou exportação de dados de clientes realizadas por este usuário.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}