'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChatWidget } from './chat-widget';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Gauge,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Share2,
  ShieldCheck,
  Settings2,
  Store,
} from 'lucide-react';

export interface StorefrontLayout {
  version: 1;
  storefrontTemplate: 'showroom' | 'estoque' | 'boutique';
  idSeller: string;
  slug: string;
  displayName: string;
  customDomain: string | null;
  branding: {
    logoUrl: string | null;
    faviconUrl: string | null;
    heroImageUrl: string | null;
    colors: { primary: string | null; secondary: string | null; accent: string | null };
    typography: { fontFamily: string | null };
    radius: string | null;
    themeName: string | null;
    tokens: Record<string, unknown>;
  };
  content: {
    description: string | null;
    socialLinks: unknown;
    phone: string | null;
    whatsapp: string | null;
    address: unknown;
    storefrontContent?: Partial<StorefrontContent> | null;
  };
  seo: unknown;
}

export interface StorefrontContent {
  heroTitle: string | null;
  heroDescription: string | null;
  inventoryTitle: string | null;
  inventoryDescription: string | null;
  aboutTitle: string | null;
  aboutDescription: string | null;
  contactTitle: string | null;
  contactDescription: string | null;
  vehicleContactNote: string | null;
  financeTitle: string | null;
  financeDisclaimer: string | null;
}

export interface StorefrontVehicle {
  slug: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  modelYear: number;
  mileage: number;
  price: number;
  description: string | null;
  status: string;
  characteristics: {
    color: string;
    fuelType: string;
    transmission: string;
    engine: string | null;
    doors: number | null;
  };
  photos: Array<{ type: string; url: string; position: number; width?: number | null; height?: number | null }>;
}

export interface StorefrontProperty {
  slug: string;
  title: string;
  propertyType: 'APARTMENT' | 'HOUSE' | 'LAND' | 'COMMERCIAL' | 'RURAL' | 'OTHER';
  transactionType: 'SALE' | 'RENT';
  status: string;
  price: number;
  areaM2: number | null;
  bedrooms: number;
  bathrooms: number;
  parkingSpaces: number;
  description: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  photos: Array<{ url: string; position: number; width: number | null; height: number | null }>;
}

interface ShowroomProps {
  store: StorefrontLayout;
  vehicles: StorefrontVehicle[];
  basePath: string;
  inventoryMode?: 'featured' | 'catalog';
}

interface VehicleDetailProps {
  store: StorefrontLayout;
  vehicle: StorefrontVehicle;
  relatedVehicles: StorefrontVehicle[];
  basePath: string;
}

export function StorefrontLoading() {
  return <main className="preview-gate"><p className="text-sm text-[#667085]">Carregando vitrine...</p></main>;
}

function safeColor(value: string | null | undefined, fallback: string) {
  return value && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function readableTextColor(color: string) {
  const channels = [1, 3, 5].map(index => Number.parseInt(color.slice(index, index + 2), 16) / 255);
  const luminance = channels
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0);
  return luminance > 0.179 ? '#17100a' : '#fff1e6';
}

function currency(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function fuelLabel(value: string) {
  const labels: Record<string, string> = {
    FLEX: 'Flex',
    GASOLINE: 'Gasolina',
    ETHANOL: 'Etanol',
    DIESEL: 'Diesel',
    ELECTRIC: 'Elétrico',
    HYBRID: 'Híbrido',
  };
  return labels[value] ?? value;
}

function transmissionLabel(value: string) {
  const labels: Record<string, string> = {
    MANUAL: 'Manual',
    AUTOMATIC: 'Automático',
    SEMI_AUTOMATIC: 'Semiautomático',
    CVT: 'CVT',
  };
  return labels[value] ?? value;
}

// Content is sanitized by the API; `html` is only ever used for storefrontContent values.
function Rich({ as: Tag, html, text, className, id }: { as: 'h1' | 'h2' | 'h3' | 'p'; html?: string | null; text: string; className?: string; id?: string }) {
  if (!html) return <Tag className={className} id={id}>{text}</Tag>;
  if (Tag !== 'p') {
    const inline = html
      .replace(/<\/(p|div|h[1-6]|blockquote|li)>\s*(?=<(p|div|h[1-6]|blockquote|li)\b)/gi, '<br>')
      .replace(/<\/?(p|div|h[1-6]|blockquote|ul|ol|li|hr)\b[^>]*>/gi, '');
    return <Tag className={className} id={id} dangerouslySetInnerHTML={{ __html: inline }} />;
  }
  return <div className={`${className ? `${className} ` : ''}rich-text`} id={id} dangerouslySetInnerHTML={{ __html: html }} />;
}

// Formats 10/11-digit Brazilian numbers as (51)8180-8241; anything else is shown as stored.
function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (value.trim().startsWith('+') || digits.length < 10 || digits.length > 11) return value;
  return `(${digits.slice(0, 2)})${digits.slice(2, digits.length - 4)}-${digits.slice(-4)}`;
}

function whatsappHref(store: StorefrontLayout, text: string) {
  const address = store.content.address && typeof store.content.address === 'object' && !Array.isArray(store.content.address)
    ? store.content.address as Record<string, unknown>
    : {};
  const addressPhone = [address.whatsapp, address.phone, address.mobile]
    .find(value => typeof value === 'string' && value.trim());
  const rawPhone = (store.content.whatsapp || store.content.phone || addressPhone || '').toString().trim();
  const phone = rawPhone.replace(/\D/g, '');
  if (!phone) return null;
  const hasInternationalPrefix = rawPhone.startsWith('+') || rawPhone.startsWith('00');
  const internationalNumber = phone.startsWith('00') ? phone.slice(2) : phone;
  const brazilNumber = hasInternationalPrefix
    ? internationalNumber
    : phone.startsWith('55') ? phone : `55${phone}`;
  return `https://web.whatsapp.com/send?phone=${brazilNumber}&text=${encodeURIComponent(text)}`;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 3.1a12.55 12.55 0 0 0-10.8 18.95L3.5 28.5l6.62-1.73A12.55 12.55 0 1 0 16 3.1Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M11.05 9.2c-.38-.84-.77-.86-1.13-.88l-.96-.02c-.34 0-.89.13-1.35.64-.47.5-1.78 1.74-1.78 4.25s1.82 4.93 2.08 5.27c.25.34 3.52 5.64 8.7 7.68 4.3 1.7 5.18 1.36 6.11 1.28.93-.09 3-1.23 3.43-2.42.42-1.19.42-2.21.3-2.42-.13-.21-.47-.34-.98-.6-.51-.25-3.01-1.49-3.48-1.66-.47-.17-.8-.25-1.14.26-.34.51-1.31 1.66-1.61 2-.3.34-.6.38-1.1.13-.51-.26-2.15-.8-4.1-2.55-1.51-1.35-2.54-3.01-2.84-3.52-.3-.51-.03-.79.23-1.04.23-.23.51-.6.76-.9.25-.3.34-.51.51-.85.17-.34.09-.64-.04-.9-.13-.25-1.12-2.78-1.57-3.75Z" fill="currentColor" transform="translate(3 0) scale(.78 .78)" />
    </svg>
  );
}

function addressLines(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  const address = value as Record<string, unknown>;
  const read = (key: string) => typeof address[key] === 'string' ? (address[key] as string).trim() : '';
  const street = [read('street'), read('number')].filter(Boolean).join(', ');
  const neighborhood = [read('complement'), read('neighborhood')].filter(Boolean).join(' · ');
  const city = [read('city'), read('state')].filter(Boolean).join(' - ');
  return [street, neighborhood, city, read('zipCode') && `CEP ${read('zipCode')}`].filter(Boolean);
}

export function storeStyle(store: StorefrontLayout) {
  const themeColors: Record<string, { primary: string; secondary: string; accent: string }> = {
    autocarro: { primary: '#1264a3', secondary: '#e8f0f7', accent: '#e7f4f1' },
    modern: { primary: '#0d6efd', secondary: '#e9ecef', accent: '#fff3cd' },
    premium: { primary: '#6f42c1', secondary: '#e2e3e5', accent: '#e2e3e5' },
    sport: { primary: '#dc3545', secondary: '#e9ecef', accent: '#ffe5e5' },
    onyx: { primary: '#d97707', secondary: '#1d1f27', accent: '#ffb77d' },
  };
  const fallback = themeColors[store.branding.themeName ?? 'autocarro'] ?? themeColors.autocarro;
  const primary = safeColor(store.branding.colors.primary, fallback.primary);
  const secondary = safeColor(store.branding.colors.secondary, fallback.secondary);
  return {
    '--store-primary': primary,
    '--store-primary-foreground': readableTextColor(primary),
    '--store-secondary': secondary,
    '--store-secondary-foreground': readableTextColor(secondary),
    '--store-accent': safeColor(store.branding.colors.accent, fallback.accent),
    '--store-font-family': 'Plus Jakarta Sans',
    '--store-font-heading': store.branding.typography.fontFamily || 'Space Grotesk',
    '--store-radius': store.branding.radius || '10px',
  } as React.CSSProperties;
}

function StoreHeader({ store, basePath, catalogMode = false, appearance = 'standard' }: { store: StorefrontLayout; basePath: string; catalogMode?: boolean; appearance?: 'standard' | 'onyx' }) {
  const contactLink = whatsappHref(store, `Olá, ${store.displayName}! Gostaria de falar com a loja.`);
  const titleFont = store.branding.typography.fontFamily || 'Space Grotesk';

  useEffect(() => {
    const fontLinkId = 'storefront-tenant-font';
    let fontLink = document.getElementById(fontLinkId) as HTMLLinkElement | null;
    if (!fontLink) {
      fontLink = document.createElement('link');
      fontLink.id = fontLinkId;
      fontLink.rel = 'stylesheet';
      document.head.appendChild(fontLink);
    }
    const fontQuery = titleFont.trim().replace(/\s+/g, '+');
    fontLink.href = `https://fonts.googleapis.com/css2?family=${fontQuery}:wght@400;500;600;700&display=swap`;
  }, [titleFont]);

  return (
    <>
      <header className={`store-header${appearance === 'onyx' ? ' store-header--onyx' : ''}`}>
        <Link href={`${basePath}/#inicio`} className="store-brand" aria-label={`Página inicial: ${store.displayName}`}>
          {store.branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={store.branding.logoUrl} alt={`Logotipo de ${store.displayName}`} className="store-logo-image" />
          ) : (
            <span className="store-logo-fallback"><Store className="size-5" /></span>
          )}
          {!store.branding.logoUrl && (<span className="store-brand-copy"><span className="store-brand-name">{store.displayName}</span></span>)}
        </Link>
        <nav className="store-nav" aria-label="Navegação da loja">
          <Link href={`${basePath}/estoque`} aria-current={catalogMode ? 'page' : undefined}>Meu estoque</Link>
          <Link href={`${basePath}/#financiamento`}>Simulação &amp; financiamento</Link>
          <Link href={`${basePath}/#avaliacao`}>Avaliar meu carro</Link>
          <Link href={`${basePath}/#sobre`}>A loja</Link>
        </nav>
        <a href={contactLink ?? `${basePath}/#contato`} target={contactLink ? '_blank' : undefined} rel={contactLink ? 'noreferrer' : undefined} className="store-contact-link">
          <Phone className="size-4" /> <span>Fale com a loja</span>
        </a>
      </header>
      <a
        href={contactLink ?? `${basePath}/#contato`}
        target={contactLink ? '_blank' : undefined}
        rel={contactLink ? 'noreferrer' : undefined}
        className={`floating-whatsapp${appearance === 'onyx' ? ' floating-whatsapp--onyx' : ''}`}
        aria-label={contactLink ? `Conversar com ${store.displayName} pelo WhatsApp` : `WhatsApp indisponível. Consulte o contato de ${store.displayName}`}
        title={contactLink ? 'Fale com a loja pelo WhatsApp' : 'Cadastre o telefone/WhatsApp da loja para ativar a conversa'}
      >
        <WhatsAppIcon className="size-5" />
        <span>WhatsApp</span>
      </a>
    </>
  );
}

export function StoreContactForm({
  store,
  vehicleSlug,
  propertySlug,
  title,
  description,
}: {
  store: StorefrontLayout;
  vehicleSlug?: string;
  propertySlug?: string;
  title?: string | null;
  description?: string | null;
}) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: vehicleSlug
      ? 'Tenho interesse neste veículo. Gostaria de receber mais informações.'
      : propertySlug
        ? 'Tenho interesse neste imóvel. Gostaria de receber mais informações.'
        : '',
    website: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'partial' | 'error'; text: string } | null>(null);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    setFeedback(null);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/public/merchants/${encodeURIComponent(store.slug)}/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, vehicleSlug, propertySlug }),
      });
      const result = await response.json().catch(() => null) as { message?: string; emailStatus?: 'sent' | 'not_configured' | 'failed' } | null;
      if (!response.ok) throw new Error(result?.message || 'Não foi possível enviar sua mensagem. Tente novamente.');

      if (result?.emailStatus === 'sent') {
        setFeedback({ type: 'success', text: 'Mensagem registrada e encaminhada por e-mail para a imobiliária.' });
      } else {
        setFeedback({ type: 'partial', text: 'Mensagem registrada nos interessados da imobiliária. A notificação por e-mail está indisponível no momento.' });
      }
      setForm({ name: '', email: '', phone: '', message: '', website: '' });
    } catch (cause) {
      setFeedback({ type: 'error', text: cause instanceof Error ? cause.message : 'Não foi possível enviar sua mensagem.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="store-contact-form">
      <div className="store-contact-form-heading">
        <Rich as="h3" html={title} text="Envie uma mensagem" />
        <Rich as="p" html={description} text="A equipe da loja receberá seus dados para retornar o contato." />
      </div>
      <form onSubmit={submit}>
        <div className="store-contact-form-grid">
          <label>Nome<input name="name" value={form.name} onChange={event => updateField('name', event.target.value)} autoComplete="name" minLength={2} maxLength={120} required /></label>
          <label>E-mail<input name="email" type="email" value={form.email} onChange={event => updateField('email', event.target.value)} autoComplete="email" maxLength={254} required /></label>
          <label className="store-contact-phone">Telefone <span>opcional</span><input name="phone" type="tel" value={form.phone} onChange={event => updateField('phone', event.target.value)} autoComplete="tel" maxLength={30} /></label>
          <label className="store-contact-message">Mensagem<textarea name="message" value={form.message} onChange={event => updateField('message', event.target.value)} minLength={5} maxLength={3000} rows={4} required /></label>
        </div>
        <label className="store-contact-honeypot" aria-hidden="true">Website<input name="website" value={form.website} onChange={event => updateField('website', event.target.value)} tabIndex={-1} autoComplete="off" /></label>
        <button type="submit" className="button-primary store-contact-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Enviando...' : 'Enviar mensagem'} <ArrowUpRight className="size-4" />
        </button>
      </form>
      {feedback && <p role={feedback.type === 'error' ? 'alert' : 'status'} className={`store-contact-feedback ${feedback.type}`}>{feedback.text}</p>}
    </div>
  );
}

function VehicleCard({ vehicle, basePath }: { vehicle: StorefrontVehicle; basePath: string }) {
  const photo = vehicle.photos[0]?.url;
     return (
       <Link href={`${basePath}/veiculos/${encodeURIComponent(vehicle.slug)}`} className="vehicle-card">
         <div className="vehicle-photo" role="img" aria-label={`${vehicle.brand} ${vehicle.model}`} style={photo ? { backgroundImage: `url("${photo}")` } : undefined}>
           {!photo && <CarFront className="size-10 text-[#aab4c0]" />}
           <span className="vehicle-year">{vehicle.year}/{vehicle.modelYear}</span>
           <span className="vehicle-status">Disponível</span>
         </div>
         <div className="vehicle-card-body">
           <div className="vehicle-card-heading">
             <div>
               <span className="vehicle-brand">{vehicle.brand}</span>
               <h3>{vehicle.model} {vehicle.version ?? ''}</h3>
             </div>
             <ArrowUpRight className="vehicle-card-arrow size-4" />
           </div>
           <div className="vehicle-card-specs">
             <span><Gauge className="size-3.5" />{Number(vehicle.mileage).toLocaleString('pt-BR')} km</span>
             <span><Fuel className="size-3.5" />{fuelLabel(vehicle.characteristics.fuelType)}</span>
             <span><Settings2 className="size-3.5" />{transmissionLabel(vehicle.characteristics.transmission)}</span>
           </div>
           <div className="vehicle-price-row">
             <div><span className="vehicle-price-label">Preço anunciado</span><strong>{currency(vehicle.price)}</strong></div>
             <span>Ver detalhes <ChevronRight className="size-3.5" /></span>
           </div>
         </div>
       </Link>
  );
}

function StandardShowroom({ store, vehicles, basePath, inventoryMode = 'featured' }: ShowroomProps) {
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [modelFilter, setModelFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [fuelFilter, setFuelFilter] = useState('');
  const [minimumPrice, setMinimumPrice] = useState('');
  const [maximumPrice, setMaximumPrice] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'recent' | 'price-asc' | 'price-desc' | 'mileage'>(inventoryMode === 'featured' ? 'popular' : 'recent');
  const [financeVehicleSlug, setFinanceVehicleSlug] = useState(vehicles[0]?.slug ?? '');
  const [downPaymentPercent, setDownPaymentPercent] = useState('30');
  const [financeTerm, setFinanceTerm] = useState('48');
  const [tradeIn, setTradeIn] = useState({ name: '', vehicle: '', year: '', mileage: '' });
  const primaryPhoto = store.branding.heroImageUrl || vehicles[0]?.photos[0]?.url;
  const copy = store.content.storefrontContent ?? {};
  const contactLink = whatsappHref(store, `Olá, ${store.displayName}! Gostaria de conhecer os veículos disponíveis.`);
  const storeAddress = addressLines(store.content.address);
  const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR');
  const brands = Array.from(new Set(vehicles.map(vehicle => vehicle.brand))).sort((first, second) => first.localeCompare(second, 'pt-BR'));
  const models = Array.from(new Set(vehicles.filter(vehicle => !brandFilter || vehicle.brand === brandFilter).map(vehicle => vehicle.model))).sort((first, second) => first.localeCompare(second, 'pt-BR'));
  const fuelTypes = Array.from(new Set(vehicles.map(vehicle => vehicle.characteristics.fuelType))).sort((first, second) => first.localeCompare(second, 'pt-BR'));
  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesSearch = `${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''} ${vehicle.year}`.toLocaleLowerCase('pt-BR').includes(normalizedSearch);
    const matchesBrand = !brandFilter || vehicle.brand === brandFilter;
    const matchesModel = !modelFilter || vehicle.model === modelFilter;
    const matchesYear = !yearFilter || vehicle.year === Number(yearFilter) || vehicle.modelYear === Number(yearFilter);
    const matchesFuel = !fuelFilter || vehicle.characteristics.fuelType === fuelFilter;
    const matchesMinimumPrice = !minimumPrice || vehicle.price >= Number(minimumPrice) * 100;
    const matchesMaximumPrice = !maximumPrice || vehicle.price <= Number(maximumPrice) * 100;
    return matchesSearch && matchesBrand && matchesModel && matchesYear && matchesFuel && matchesMinimumPrice && matchesMaximumPrice;
  }).sort((first, second) => {
    if (sortBy === 'popular') return 0;
    if (sortBy === 'price-asc') return first.price - second.price;
    if (sortBy === 'price-desc') return second.price - first.price;
    if (sortBy === 'mileage') return first.mileage - second.mileage;
    return first.year === second.year ? second.modelYear - first.modelYear : second.year - first.year;
  });
  const displayedVehicles = inventoryMode === 'featured' ? filteredVehicles.slice(0, 6) : filteredVehicles;
  const selectedFinanceVehicle = vehicles.find(vehicle => vehicle.slug === financeVehicleSlug) ?? vehicles[0];
  const downPaymentAmount = selectedFinanceVehicle ? selectedFinanceVehicle.price * Number(downPaymentPercent) / 100 : 0;
  const balanceAmount = selectedFinanceVehicle ? selectedFinanceVehicle.price - downPaymentAmount : 0;
  const monthlyBaseAmount = balanceAmount / Number(financeTerm);
  const financeLink = selectedFinanceVehicle
    ? whatsappHref(store, `Olá, ${store.displayName}! Gostaria de consultar condições para o ${selectedFinanceVehicle.brand} ${selectedFinanceVehicle.model} ${selectedFinanceVehicle.year}, anunciado por ${currency(selectedFinanceVehicle.price)}.`)
    : contactLink;
  const tradeInMessage = [
    `Olá, ${store.displayName}! Gostaria de avaliar meu veículo para troca.`,
    tradeIn.name && `Nome: ${tradeIn.name}`,
    tradeIn.vehicle && `Veículo: ${tradeIn.vehicle}`,
    tradeIn.year && `Ano: ${tradeIn.year}`,
    tradeIn.mileage && `Quilometragem aproximada: ${tradeIn.mileage} km`,
  ].filter(Boolean).join('\n');
  const tradeInLink = whatsappHref(store, tradeInMessage);

  const clearFilters = () => {
    setSearch('');
    setBrandFilter('');
    setModelFilter('');
    setYearFilter('');
    setFuelFilter('');
    setMinimumPrice('');
    setMaximumPrice('');
  };

  const submitHeroFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    document.getElementById('estoque')?.scrollIntoView({ behavior: 'smooth' });
  };

  const vehicleFilterForm = (
    <form onSubmit={submitHeroFilters} className="hero-vehicle-filters" aria-label="Filtros de veículos">
      <label><span>Marca</span><select value={brandFilter} onChange={event => { setBrandFilter(event.target.value); setModelFilter(''); }}><option value="">Todas as marcas</option>{brands.map(brand => <option key={brand} value={brand}>{brand}</option>)}</select></label>
      <label><span>Modelo</span><select value={modelFilter} onChange={event => setModelFilter(event.target.value)} disabled={!brandFilter}><option value="">{brandFilter ? 'Todos os modelos' : 'Selecione uma marca'}</option>{models.map(model => <option key={model} value={model}>{model}</option>)}</select></label>
      <label><span>Ano</span><input type="number" min="1886" max={new Date().getFullYear() + 2} value={yearFilter} onChange={event => setYearFilter(event.target.value)} placeholder="Qualquer ano" /></label>
      <label><span>Combustível</span><select value={fuelFilter} onChange={event => setFuelFilter(event.target.value)}><option value="">Todos</option>{fuelTypes.map(fuel => <option key={fuel} value={fuel}>{fuelLabel(fuel)}</option>)}</select></label>
      <label><span>Preço mín. (R$)</span><input type="number" min="0" step="1000" value={minimumPrice} onChange={event => setMinimumPrice(event.target.value)} placeholder="Sem mínimo" /></label>
      <label><span>Preço máx. (R$)</span><input type="number" min="0" step="1000" value={maximumPrice} onChange={event => setMaximumPrice(event.target.value)} placeholder="Sem máximo" /></label>
      <button type="submit" className="button-primary"><Search className="size-4" /> Buscar estoque</button>
    </form>
  );

  return (
    <main className={`storefront ${inventoryMode === 'catalog' ? 'storefront-catalog' : ''}`} style={storeStyle(store)}>
      <StoreHeader store={store} basePath={basePath} catalogMode={inventoryMode === 'catalog'} />
      {inventoryMode === 'featured' ? <section id="inicio" className="showroom-hero">
        <div className={`showroom-hero-image ${primaryPhoto ? '' : 'showroom-hero-empty'}`} style={primaryPhoto ? { backgroundImage: `url("${primaryPhoto}")` } : undefined} />
        <div className="showroom-hero-overlay" />
        <div className="showroom-hero-content">
          <span className="showroom-eyebrow"><ShieldCheck className="size-4" /> {store.displayName}</span>
            <Rich as="h1" html={copy.heroTitle} text={'Encontre seu próximo carro.'} />
            <Rich as="p" html={copy.heroDescription} text={store.content.description || `Explore os veículos disponíveis da ${store.displayName} e fale diretamente com a equipe.`} />
          <div className="showroom-hero-actions">
            <a href="#estoque" className="button-primary">Ver estoque <ArrowRight className="size-4" /></a>
            {contactLink && <a href={contactLink} target="_blank" rel="noreferrer" className="button-hero-secondary"><MessageCircle className="size-4" /> Falar no WhatsApp</a>}
          </div>
          {storeAddress.length > 0 && <div className="hero-store-location"><MapPin className="size-4" /><span>{storeAddress.join(' · ')}</span></div>}
          <div className="showroom-stock-count"><strong>{vehicles.length.toLocaleString('pt-BR')}</strong><span>veículos disponíveis</span></div>
          {vehicleFilterForm}
        </div>
      </section> : (
        <section id="inicio" className="catalog-page-heading">
          <div className="catalog-page-heading-inner">
            <nav aria-label="Você está em"><Link href={`${basePath}/#inicio`}>Início</Link><ChevronRight className="size-3.5" /><span>Meu estoque</span></nav>
            <span className="section-eyebrow">{store.displayName}</span>
            <Rich as="h1" html={copy.inventoryTitle} text={'Meu estoque'} />
            <Rich as="p" html={copy.inventoryDescription} text={'Encontre o veículo certo entre os modelos disponíveis na loja.'} />
            {vehicleFilterForm}
          </div>
        </section>
      )}

      <section aria-label="Filtrar combustível" className="inventory-shortcuts">
        <div className="inventory-shortcuts-inner">
          <strong>Combustível</strong>
          <button type="button" aria-pressed={!fuelFilter} onClick={() => setFuelFilter('')} className={!fuelFilter ? 'active' : ''}>Todos ({vehicles.length})</button>
          {fuelTypes.map(fuel => <button key={fuel} type="button" aria-pressed={fuelFilter === fuel} onClick={() => setFuelFilter(current => current === fuel ? '' : fuel)} className={fuelFilter === fuel ? 'active' : ''}>{fuelLabel(fuel)} ({vehicles.filter(vehicle => vehicle.characteristics.fuelType === fuel).length})</button>)}
          <label className="inventory-sort">Ordenar por<select value={sortBy} onChange={event => setSortBy(event.target.value as typeof sortBy)}><option value="recent">Ano mais recente</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option><option value="mileage">Menor quilometragem</option></select></label>
        </div>
      </section>

      <section id="estoque" className="showroom-inventory">
        <div className="inventory-heading">
          <div>
            <span className="section-eyebrow">{inventoryMode === 'featured' ? 'Os mais vistos' : 'Catálogo completo'}</span>
            <Rich as="h2" html={copy.inventoryTitle} text={(inventoryMode === 'featured' ? 'Destaques do estoque' : 'Veículos disponíveis')} />
            <Rich as="p" html={copy.inventoryDescription} text={(inventoryMode === 'featured' ? `Exibindo ${displayedVehicles.length} de ${filteredVehicles.length} veículos encontrados.` : `${filteredVehicles.length} ${filteredVehicles.length === 1 ? 'veículo encontrado' : 'veículos encontrados'} para os filtros selecionados.`)} />
          </div>
          {inventoryMode === 'featured' && vehicles.length > 6 && <Link href={`${basePath}/estoque`} className="view-full-inventory">Ver todo o estoque <ArrowRight className="size-4" /></Link>}
          <label className="inventory-search">
            <Search className="size-4" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Filtrar por marca, modelo ou versão" aria-label="Buscar veículo" />
          </label>
        </div>

        {displayedVehicles.length ? (
          <div className="vehicle-grid">
            {displayedVehicles.map(vehicle => <VehicleCard key={vehicle.slug} vehicle={vehicle} basePath={basePath} />)}
          </div>
        ) : (
          <div className="inventory-empty">
            <CarFront className="size-8" />
            <p>{vehicles.length ? 'Nenhum veículo corresponde à busca.' : 'A loja está preparando novos veículos para o estoque.'}</p>
            {(search || brandFilter || modelFilter || yearFilter || fuelFilter || minimumPrice || maximumPrice) && <button type="button" onClick={clearFilters}>Limpar filtros</button>}
          </div>
        )}
      </section>

      {inventoryMode === 'featured' && <section className="store-tools" aria-label="Avaliação e condições de compra">
        <article id="avaliacao" className="store-tool-card">
          <span className="store-tool-tag"><CarFront className="size-3.5" /> Avaliação de usado</span>
          <h2>Vai dar seu carro na troca?</h2>
          <p>Informe os dados básicos e envie a solicitação diretamente para o WhatsApp da loja.</p>
          {contactLink ? (
            <form className="trade-in-form" onSubmit={event => { event.preventDefault(); if (tradeInLink) window.open(tradeInLink, '_blank', 'noopener,noreferrer'); }}>
              <input value={tradeIn.vehicle} onChange={event => setTradeIn(current => ({ ...current, vehicle: event.target.value }))} placeholder="Marca e modelo" aria-label="Marca e modelo do veículo para avaliação" />
              <input value={tradeIn.year} onChange={event => setTradeIn(current => ({ ...current, year: event.target.value }))} placeholder="Ano" inputMode="numeric" aria-label="Ano do veículo para avaliação" />
              <input value={tradeIn.mileage} onChange={event => setTradeIn(current => ({ ...current, mileage: event.target.value.replace(/\D/g, '') }))} placeholder="Quilometragem" inputMode="numeric" aria-label="Quilometragem do veículo para avaliação" />
              <input value={tradeIn.name} onChange={event => setTradeIn(current => ({ ...current, name: event.target.value }))} placeholder="Seu nome (opcional)" aria-label="Seu nome" />
              <button type="submit" className="button-primary">Solicitar avaliação <ArrowUpRight className="size-4" /></button>
            </form>
          ) : <a href={store.content.phone ? `tel:${store.content.phone.replace(/[^\d+]/g, '')}` : `${basePath}/#contato`} className="button-primary">Consultar a loja <Phone className="size-4" /></a>}
          <span className="store-tool-note"><ShieldCheck className="size-3.5" /> A solicitação é enviada diretamente à loja e não fica armazenada nesta página.</span>
        </article>

        <article id="financiamento" className="store-tool-card finance-tool-card">
          <span className="store-tool-tag"><Calculator className="size-3.5" /> Planeje sua compra</span>
          <h2>Consulte condições para um veículo</h2>
          <p>Veja a entrada e o saldo calculados sobre o preço anunciado. Juros e aprovação dependem da instituição financeira.</p>
          {vehicles.length ? (
            <>
              <label className="finance-vehicle-select">Veículo<select value={financeVehicleSlug} onChange={event => setFinanceVehicleSlug(event.target.value)}>{vehicles.map(vehicle => <option key={vehicle.slug} value={vehicle.slug}>{vehicle.brand} {vehicle.model} {vehicle.year} — {currency(vehicle.price)}</option>)}</select></label>
              <label className="finance-entry-control">Entrada ({downPaymentPercent}%)<input type="range" min="0" max="80" step="5" value={downPaymentPercent} onChange={event => setDownPaymentPercent(event.target.value)} /></label>
              <label className="finance-term-control">Prazo desejado<select value={financeTerm} onChange={event => setFinanceTerm(event.target.value)}><option value="24">24 meses</option><option value="36">36 meses</option><option value="48">48 meses</option><option value="60">60 meses</option></select></label>
              <div className="finance-summary">
                <span>Preço anunciado <strong>{selectedFinanceVehicle ? currency(selectedFinanceVehicle.price) : '—'}</strong></span>
                <span>Entrada <strong>{currency(downPaymentAmount)}</strong></span>
                <span>Saldo de referência <strong>{currency(balanceAmount)}</strong></span>
                <span>Base mensal sem juros ({financeTerm}x) <strong>{currency(monthlyBaseAmount)}</strong></span>
                <small>Valores sem juros ou taxas; não representam proposta de financiamento.</small>
              </div>
              {financeLink && <a href={financeLink} target="_blank" rel="noreferrer" className="button-primary finance-contact-button">Consultar financiamento <ArrowUpRight className="size-4" /></a>}
            </>
          ) : <p className="inventory-empty finance-empty">Quando houver veículos no estoque, os valores aparecerão aqui.</p>}
        </article>
      </section>}

      {inventoryMode === 'featured' && <section id="sobre" className="store-about">
        <div className="store-about-inner">
          <div className="about-copy">
            <span className="section-eyebrow"><Store className="size-4" /> Sobre a loja</span>
            <Rich as="h2" html={copy.aboutTitle} text={'Um bom caminho para o seu próximo carro.'} />
            <Rich as="p" html={copy.aboutDescription} text={store.content.description || `Conheça os veículos da ${store.displayName} e converse com a equipe para encontrar a opção ideal para você.`} />
            <div className="about-stock-summary">
              <CarFront className="size-5" />
              <span><strong>{vehicles.length.toLocaleString('pt-BR')}</strong> {vehicles.length === 1 ? 'veículo anunciado' : 'veículos anunciados'} nesta vitrine</span>
            </div>
          </div>
          <aside id="contato" className="about-contact">
            <div className="about-contact-heading">
              <span className="about-contact-kicker">Atendimento da loja</span>
              <Rich as="h3" html={copy.contactTitle} text={'Fale com a equipe'} />
              <Rich as="p" html={copy.contactDescription} text={`Tire suas dúvidas diretamente com a ${store.displayName}.`} />
            </div>
            {storeAddress.length > 0 && (
              <div className="about-address">
                <MapPin className="size-5" />
                <address>{storeAddress.map((line, index) => <span key={`${index}-${line}`}>{line}</span>)}</address>
              </div>
            )}
            {(store.content.phone || contactLink) && (
              <div className="about-contact-actions">
                {store.content.phone && <a href={`tel:${store.content.phone.replace(/[^\d+]/g, '')}`}><Phone className="size-4" /> {formatPhone(store.content.phone)}</a>}
                {contactLink && <a href={contactLink} target="_blank" rel="noreferrer" className="about-whatsapp-link"><MessageCircle className="size-4" /> Chamar no WhatsApp <ArrowUpRight className="size-4" /></a>}
              </div>
            )}
            <StoreContactForm store={store} title={copy.contactTitle} description={copy.contactDescription} />
          </aside>
        </div>
      </section>}

      <footer className="store-footer">
        <div className="store-footer-main">
          <div className="store-footer-identity">
            <Link href={`${basePath}/#inicio`} className="store-footer-brand">{store.displayName}</Link>
            <span className="store-footer-store">Vitrine de {store.displayName}</span>
            <p>{store.content.description || `Estoque e atendimento da ${store.displayName}.`}</p>
          </div>
          <nav className="store-footer-links" aria-label="Links do rodapé">
            <Link href={`${basePath}/#estoque`}>Estoque</Link>
            <Link href={`${basePath}/#avaliacao`}>Avalie seu veículo</Link>
            <Link href={`${basePath}/#financiamento`}>Simulação</Link>
            <Link href={`${basePath}/#sobre`}>Contato</Link>
          </nav>
          <div className="store-footer-contact">
            {store.content.phone && <a href={`tel:${store.content.phone.replace(/[^\d+]/g, '')}`}><Phone className="size-4" /> {formatPhone(store.content.phone)}</a>}
            {contactLink && <a href={contactLink} target="_blank" rel="noreferrer"><ArrowUpRight className="size-4" /> WhatsApp da loja</a>}
          </div>
        </div>
        <div className="store-footer-bottom">
          <span>© {new Date().getFullYear()} {store.displayName}. Todos os direitos reservados.</span>
          <span>Vitrine por <strong>RevendaWebCar</strong></span>
        </div>
      </footer>
    </main>
  );
}

function StandardStorefrontVehicleDetail({ store, vehicle, relatedVehicles, basePath }: VehicleDetailProps) {
  const photos = [...vehicle.photos].sort((first, second) => first.position - second.position);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [downPaymentPercent, setDownPaymentPercent] = useState(30);
  const [financeTerm, setFinanceTerm] = useState(48);
  const [shareMessage, setShareMessage] = useState('');
  const photo = photos[activePhotoIndex]?.url;
  const copy = store.content.storefrontContent ?? {};
  const storeAddress = addressLines(store.content.address);
  const contactLink = whatsappHref(store, `Olá, ${store.displayName}! Tenho interesse no ${vehicle.brand} ${vehicle.model} ${vehicle.year}.`);
  const financingLink = whatsappHref(store, `Olá, ${store.displayName}! Gostaria de consultar condições para o ${vehicle.brand} ${vehicle.model} ${vehicle.year}, anunciado por ${currency(vehicle.price)}.`);
  const downPaymentAmount = vehicle.price * downPaymentPercent / 100;
  const financeBalance = vehicle.price - downPaymentAmount;
  const specifications = [
    ['Ano / modelo', `${vehicle.year} / ${vehicle.modelYear}`],
    ['Quilometragem', `${Number(vehicle.mileage).toLocaleString('pt-BR')} km`],
    ['Combustível', fuelLabel(vehicle.characteristics.fuelType)],
    ['Câmbio', transmissionLabel(vehicle.characteristics.transmission)],
    ['Cor', vehicle.characteristics.color],
    ['Motor', vehicle.characteristics.engine],
    ['Portas', vehicle.characteristics.doors ? String(vehicle.characteristics.doors) : null],
  ].filter((specification): specification is [string, string] => Boolean(specification[1]));

  const shareVehicle = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: `${vehicle.brand} ${vehicle.model}`, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShareMessage('Link copiado');
        window.setTimeout(() => setShareMessage(''), 2200);
      }
    } catch {
      setShareMessage('Não foi possível compartilhar o link.');
    }
  };

  const changePhoto = (offset: number) => {
    setActivePhotoIndex(current => (current + offset + photos.length) % photos.length);
  };

  return (
    <main className="storefront" style={storeStyle(store)}>
      <StoreHeader store={store} basePath={basePath} />
      <div className="vehicle-detail-shell">
        <div className="vehicle-detail-utility">
          <nav className="vehicle-breadcrumb" aria-label="Você está em">
            <Link href={`${basePath}/#inicio`}>Início</Link><ChevronRight className="size-3.5" />
            <Link href={`${basePath}/#estoque`}>Estoque</Link><ChevronRight className="size-3.5" />
            <span>{vehicle.brand} {vehicle.model}</span>
          </nav>
          <div className="vehicle-detail-utility-actions">
            <Link href={`${basePath}/#estoque`} className="back-to-stock"><ArrowLeft className="size-4" /> Voltar ao estoque</Link>
            <button type="button" className="vehicle-share-button" onClick={shareVehicle} title="Compartilhar veículo" aria-label="Compartilhar veículo"><Share2 className="size-4" /></button>
            {shareMessage && <span role="status" className="vehicle-share-status">{shareMessage}</span>}
          </div>
        </div>

        <section className="vehicle-detail-layout">
          <div className="vehicle-detail-main">
            <div className="vehicle-gallery">
              <div className={`vehicle-gallery-stage ${photo ? '' : 'vehicle-detail-photo-empty'}`} role="group" aria-label={`${vehicle.brand} ${vehicle.model}${photo ? `, foto ${activePhotoIndex + 1} de ${photos.length}` : ', sem fotos cadastradas'}`} style={photo ? { backgroundImage: `url("${photo}")` } : undefined}>
                {!photo && <CarFront className="size-16 text-[#aab4c0]" />}
                {photos.length > 1 && <>
                  <button type="button" className="gallery-arrow gallery-arrow-previous" onClick={() => changePhoto(-1)} aria-label="Foto anterior"><ChevronLeft className="size-5" /></button>
                  <button type="button" className="gallery-arrow gallery-arrow-next" onClick={() => changePhoto(1)} aria-label="Próxima foto"><ChevronRight className="size-5" /></button>
                </>}
                <span className="gallery-photo-count">{photos.length ? `Foto ${activePhotoIndex + 1} de ${photos.length}` : 'Fotos não cadastradas'}</span>
                <span className="gallery-year-badge">{vehicle.year}/{vehicle.modelYear}</span>
              </div>
              {photos.length > 1 && (
                <div className="vehicle-gallery-thumbnails" aria-label="Fotos do veículo">
                  {photos.map((item, index) => (
                    <button key={`${item.position}-${item.url}`} type="button" aria-label={`Ver foto ${index + 1}`} aria-pressed={activePhotoIndex === index} className={activePhotoIndex === index ? 'active' : ''} onClick={() => setActivePhotoIndex(index)}>
                      <span style={{ backgroundImage: `url("${item.url}")` }} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {vehicle.description && (
              <section className="vehicle-detail-content-panel">
                <span className="vehicle-detail-section-kicker">Sobre este veículo</span>
                <h2>Descrição</h2>
                <p className="vehicle-description">{vehicle.description}</p>
              </section>
            )}

            <section className="vehicle-detail-content-panel">
              <span className="vehicle-detail-section-kicker">Dados informados pela loja</span>
              <h2>Especificações</h2>
              <dl className="vehicle-specification-grid">
                {specifications.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
            </section>
          </div>

          <aside className="vehicle-detail-sidebar">
            <section className="vehicle-purchase-panel">
              <span className="section-eyebrow">{vehicle.brand}</span>
              <h1>{vehicle.model} {vehicle.version ?? ''}</h1>
              <div className="vehicle-detail-tags">
                <span>{vehicle.year}/{vehicle.modelYear}</span>
                <span>{Number(vehicle.mileage).toLocaleString('pt-BR')} km</span>
                <span>{fuelLabel(vehicle.characteristics.fuelType)}</span>
                <span>{transmissionLabel(vehicle.characteristics.transmission)}</span>
                <span>{vehicle.characteristics.color}</span>
              </div>
              <div className="vehicle-purchase-price">
                <span>Preço anunciado</span>
                <strong>{currency(vehicle.price)}</strong>
              </div>
              {contactLink
                ? <a href={contactLink} target="_blank" rel="noreferrer" className="button-primary vehicle-contact-button"><MessageCircle className="size-4" /> Falar no WhatsApp <ArrowUpRight className="size-4" /></a>
                : <a href={store.content.phone ? `tel:${store.content.phone.replace(/[^\d+]/g, '')}` : `${basePath}/#contato`} className="button-primary vehicle-contact-button"><Phone className="size-4" /> Fale com a loja</a>}
              <Rich as="p" className="vehicle-contact-note" html={copy.vehicleContactNote} text={'Consulte disponibilidade e condições diretamente com a loja.'} />
            </section>

            <section className="vehicle-finance-panel" aria-labelledby="vehicle-finance-title">
              <div className="vehicle-finance-heading"><Calculator className="size-5" /><Rich as="h2" id="vehicle-finance-title" html={copy.financeTitle} text={'Simular valores'} /></div>
              <label className="vehicle-down-payment-label" htmlFor="vehicle-down-payment"><span>Entrada ({downPaymentPercent}%)</span><strong>{currency(downPaymentAmount)}</strong></label>
              <input id="vehicle-down-payment" className="vehicle-down-payment" type="range" min="0" max="80" step="5" value={downPaymentPercent} onChange={event => setDownPaymentPercent(Number(event.target.value))} />
              <div className="vehicle-finance-terms" role="group" aria-label="Prazo para cálculo de referência">
                {[36, 48, 60].map(term => <button key={term} type="button" aria-pressed={financeTerm === term} onClick={() => setFinanceTerm(term)}><span>{term} parcelas de</span><strong>{currency(financeBalance / term)}</strong></button>)}
              </div>
              <Rich as="p" className="vehicle-finance-disclaimer" html={copy.financeDisclaimer} text={'Valores de referência sem juros ou taxas. Não representam oferta, aprovação ou condição de financiamento.'} />
              {financingLink && <a href={financingLink} target="_blank" rel="noreferrer" className="vehicle-finance-contact">Consultar condições com a loja <ArrowUpRight className="size-4" /></a>}
            </section>

            <section className="vehicle-store-panel">
              <span className="vehicle-detail-section-kicker">Atendimento</span>
              <h2>{store.displayName}</h2>
              {storeAddress.length > 0 && <address>{storeAddress.map((line, index) => <span key={`${index}-${line}`}>{line}</span>)}</address>}
              {store.content.phone && <a href={`tel:${store.content.phone.replace(/[^\d+]/g, '')}`}><Phone className="size-4" /> {formatPhone(store.content.phone)}</a>}
              {contactLink && <a href={contactLink} target="_blank" rel="noreferrer"><Phone className="size-4" /> WhatsApp da loja <ArrowUpRight className="size-4" /></a>}
              <StoreContactForm store={store} vehicleSlug={vehicle.slug} title={copy.contactTitle} description={copy.contactDescription} />
            </section>
          </aside>
        </section>

        {relatedVehicles.length > 0 && (
          <section className="related-vehicles">
            <div className="related-vehicles-heading"><div><span className="section-eyebrow">Mais opções do estoque</span><h2>Outros veículos para conhecer</h2></div><Link href={`${basePath}/#estoque`}>Ver estoque <ArrowUpRight className="size-4" /></Link></div>
            <div className="vehicle-grid">{relatedVehicles.map(item => <VehicleCard key={item.slug} vehicle={item} basePath={basePath} />)}</div>
          </section>
        )}
      </div>
      <footer className="store-footer">
        <div className="store-footer-main">
          <div className="store-footer-identity">
            <Link href={`${basePath}/#inicio`} className="store-footer-brand">{store.displayName}</Link>
            <span className="store-footer-store">Vitrine de {store.displayName}</span>
            <p>{store.content.description || `Estoque e atendimento da ${store.displayName}.`}</p>
          </div>
          <nav className="store-footer-links" aria-label="Links do rodapé">
            <Link href={`${basePath}/#estoque`}>Estoque</Link>
            <Link href={`${basePath}/#sobre`}>Contato</Link>
          </nav>
          <div className="store-footer-contact">
            {store.content.phone && <a href={`tel:${store.content.phone.replace(/[^\d+]/g, '')}`}><Phone className="size-4" /> {formatPhone(store.content.phone)}</a>}
            {contactLink && <a href={contactLink} target="_blank" rel="noreferrer"><ArrowUpRight className="size-4" /> WhatsApp da loja</a>}
          </div>
        </div>
        <div className="store-footer-bottom">
          <span>© {new Date().getFullYear()} {store.displayName}. Todos os direitos reservados.</span>
          <span>Vitrine por <strong>RevendaWebCar</strong></span>
        </div>
      </footer>
    </main>
  );
}

function OnyxShowroom({ store, vehicles, basePath, inventoryMode = 'featured' }: ShowroomProps) {
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [financeVehicleSlug, setFinanceVehicleSlug] = useState(vehicles[0]?.slug ?? '');
  const [downPaymentPercent, setDownPaymentPercent] = useState(30);
  const [financeTerm, setFinanceTerm] = useState(36);
  const [tradeIn, setTradeIn] = useState({ name: '', vehicle: '', year: '' });
  const copy = store.content.storefrontContent ?? {};
  const primaryVehicle = vehicles[0];
  const primaryPhoto = store.branding.heroImageUrl || primaryVehicle?.photos[0]?.url;
  const contactLink = whatsappHref(store, `Olá, ${store.displayName}! Gostaria de conhecer os veículos disponíveis.`);
  const brands = Array.from(new Set(vehicles.map(vehicle => vehicle.brand))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesBrand = !brandFilter || vehicle.brand === brandFilter;
    const searchText = `${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''} ${vehicle.year}`.toLocaleLowerCase('pt-BR');
    return matchesBrand && searchText.includes(search.trim().toLocaleLowerCase('pt-BR'));
  });
  const displayedVehicles = inventoryMode === 'featured' ? filteredVehicles.slice(0, 6) : filteredVehicles;
  const selectedFinanceVehicle = vehicles.find(vehicle => vehicle.slug === financeVehicleSlug) ?? vehicles[0];
  const financeDownPayment = selectedFinanceVehicle ? selectedFinanceVehicle.price * downPaymentPercent / 100 : 0;
  const financeMonthlyAmount = selectedFinanceVehicle
    ? (selectedFinanceVehicle.price - financeDownPayment) / financeTerm
    : 0;
  const tradeInLink = whatsappHref(store, [
    `Olá, ${store.displayName}! Gostaria de avaliar meu veículo para troca.`,
    tradeIn.name && `Nome: ${tradeIn.name}`,
    tradeIn.vehicle && `Veículo: ${tradeIn.vehicle}`,
    tradeIn.year && `Ano: ${tradeIn.year}`,
  ].filter(Boolean).join('\n'));

  return (
    <main className="storefront storefront-onyx" style={storeStyle(store)}>
      <StoreHeader store={store} basePath={basePath} catalogMode={inventoryMode === 'catalog'} appearance="onyx" />
      {inventoryMode === 'featured' ? (
        <section id="inicio" className="onyx-hero">
          <div className="onyx-hero-copy">
            <span className="onyx-eyebrow"><ShieldCheck className="size-3.5" /> Showroom exclusivo · {store.displayName}</span>
            <Rich as="h1" html={copy.heroTitle} text={'Uma nova experiência para encontrar seu próximo carro.'} />
            <Rich as="p" html={copy.heroDescription} text={store.content.description || `Explore o acervo da ${store.displayName} e converse diretamente com a equipe.`} />
            <div className="onyx-hero-actions">
              <a href="#estoque" className="onyx-button-primary">Ver estoque <ArrowRight className="size-4" /></a>
              {contactLink && <a href={contactLink} target="_blank" rel="noreferrer" className="onyx-button-secondary"><MessageCircle className="size-4" /> Falar no WhatsApp</a>}
            </div>
          </div>
          <Link
            href={!store.branding.heroImageUrl && primaryVehicle ? `${basePath}/veiculos/${encodeURIComponent(primaryVehicle.slug)}` : '#estoque'}
            className={`onyx-hero-visual${primaryPhoto ? '' : ' onyx-hero-visual--empty'}`}
            style={primaryPhoto ? { backgroundImage: `linear-gradient(0deg, rgba(5,7,10,.88), transparent 55%), url("${primaryPhoto}")` } : undefined}
            aria-label={!store.branding.heroImageUrl && primaryVehicle ? `Ver ${primaryVehicle.brand} ${primaryVehicle.model}` : 'Explore o estoque'}
          >
            <span className="onyx-featured-label"><span /> {store.branding.heroImageUrl ? 'Conheça nosso acervo' : 'Destaque do acervo'}</span>
            <span className="onyx-featured-info">
              <span>{!store.branding.heroImageUrl && primaryVehicle ? `${primaryVehicle.brand} ${primaryVehicle.model} ${primaryVehicle.version ?? ''}` : 'Descubra nosso acervo'}</span>
              <strong>{!store.branding.heroImageUrl && primaryVehicle ? currency(primaryVehicle.price) : store.displayName}</strong>
            </span>
            <span className="onyx-featured-action">{!store.branding.heroImageUrl && primaryVehicle ? 'Ver veículo' : 'Ver estoque'} <ArrowUpRight className="size-4" /></span>
          </Link>
          <div className="onyx-trust-grid">
            <div><ShieldCheck className="size-4" /><strong>{vehicles.length.toLocaleString('pt-BR')}</strong><span>veículos disponíveis</span></div>
            <div><MessageCircle className="size-4" /><strong>Atendimento</strong><span>direto com a loja</span></div>
            <div><CarFront className="size-4" /><strong>Seu próximo carro</strong><span>começa por aqui</span></div>
          </div>
        </section>
      ) : (
        <section id="inicio" className="onyx-catalog-heading">
          <span className="onyx-eyebrow"><Store className="size-3.5" /> {store.displayName}</span>
          <Rich as="h1" html={copy.inventoryTitle} text={'Acervo disponível'} />
          <Rich as="p" html={copy.inventoryDescription} text={'Encontre o veículo ideal entre os modelos disponíveis.'} />
        </section>
      )}

      <section className="onyx-filter-bar" aria-label="Buscar e filtrar veículos">
        <label><Search className="size-4" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Marca, modelo ou versão" aria-label="Buscar veículo por marca, modelo ou versão" /></label>
        <label className="onyx-brand-filter"><span>Marca</span><select value={brandFilter} onChange={event => setBrandFilter(event.target.value)} aria-label="Filtrar por marca"><option value="">Todas as marcas</option>{brands.map(brand => <option key={brand} value={brand}>{brand}</option>)}</select></label>
        <a href="#estoque" className="onyx-button-primary"><Search className="size-4" /><span>Buscar estoque</span></a>
      </section>

      <section id="estoque" className="onyx-inventory">
        <div className="onyx-section-heading">
          <div><span className="onyx-eyebrow">{inventoryMode === 'featured' ? 'Curadoria de veículos' : 'Catálogo completo'}</span><Rich as="h2" html={copy.inventoryTitle} text={(inventoryMode === 'featured' ? 'Destaques do acervo' : 'Veículos disponíveis')} /></div>
          <p>{displayedVehicles.length} {displayedVehicles.length === 1 ? 'veículo' : 'veículos'} encontrados</p>
          {inventoryMode === 'featured' && vehicles.length > 6 && <Link href={`${basePath}/estoque`} className="onyx-text-link">Ver acervo completo <ArrowRight className="size-4" /></Link>}
        </div>
        {displayedVehicles.length ? (
          <div className="onyx-vehicle-list">
            {displayedVehicles.map(vehicle => <VehicleCard key={vehicle.slug} vehicle={vehicle} basePath={basePath} />)}
          </div>
        ) : (
          <div className="onyx-empty-state"><CarFront className="size-8" /><p>{vehicles.length ? 'Nenhum veículo corresponde à busca.' : 'A loja está preparando novos veículos para o estoque.'}</p></div>
        )}
      </section>

      {inventoryMode === 'featured' && (
        <>
          <section className="onyx-tools" aria-label="Serviços para compradores">
            <article id="avaliacao" className="onyx-tool-card">
              <span className="onyx-eyebrow"><CarFront className="size-3.5" /> Avaliação de seminovo</span>
              <h2>Seu próximo carro começa com uma boa troca.</h2>
              <p>Conte um pouco sobre seu veículo e envie os dados diretamente para a equipe da loja.</p>
              {tradeInLink ? (
                <form onSubmit={event => { event.preventDefault(); window.open(tradeInLink, '_blank', 'noopener,noreferrer'); }} className="onyx-trade-form">
                  <input value={tradeIn.vehicle} onChange={event => setTradeIn(current => ({ ...current, vehicle: event.target.value }))} placeholder="Marca e modelo" aria-label="Marca e modelo do veículo para avaliação" />
                  <input value={tradeIn.year} onChange={event => setTradeIn(current => ({ ...current, year: event.target.value.replace(/\D/g, '') }))} placeholder="Ano" inputMode="numeric" aria-label="Ano do veículo para avaliação" />
                  <input value={tradeIn.name} onChange={event => setTradeIn(current => ({ ...current, name: event.target.value }))} placeholder="Seu nome (opcional)" aria-label="Seu nome" />
                  <button type="submit" className="onyx-button-primary">Solicitar avaliação <ArrowUpRight className="size-4" /></button>
                </form>
              ) : <a className="onyx-button-primary" href={store.content.phone ? `tel:${store.content.phone.replace(/[^\d+]/g, '')}` : `${basePath}/#contato`}>Fale com a loja <Phone className="size-4" /></a>}
            </article>
            <article id="financiamento" className="onyx-tool-card onyx-finance-card">
              <span className="onyx-eyebrow"><Calculator className="size-3.5" /> Planeje sua compra</span>
              <h2>Simule condições para seu próximo veículo.</h2>
              {vehicles.length > 0 ? (
                <>
                  <label className="onyx-finance-select">Veículo<select value={financeVehicleSlug} onChange={event => setFinanceVehicleSlug(event.target.value)}>{vehicles.map(vehicle => <option key={vehicle.slug} value={vehicle.slug}>{vehicle.brand} {vehicle.model} — {currency(vehicle.price)}</option>)}</select></label>
                  <label className="onyx-range-label">Entrada ({downPaymentPercent}%)<input type="range" min="0" max="80" step="5" value={downPaymentPercent} onChange={event => setDownPaymentPercent(Number(event.target.value))} /></label>
                  <label className="onyx-finance-select">Prazo<select value={financeTerm} onChange={event => setFinanceTerm(Number(event.target.value))}><option value={24}>24 meses</option><option value={36}>36 meses</option><option value={48}>48 meses</option><option value={60}>60 meses</option></select></label>
                  <div className="onyx-finance-summary"><span>{currency(financeDownPayment)} de entrada</span><strong>{currency(financeMonthlyAmount)} <small>/ mês sem juros · {financeTerm}x</small></strong></div>
                  <p className="onyx-disclaimer">Estimativa sem juros ou taxas; não representa proposta de financiamento.</p>
                  {contactLink && <a href={contactLink} target="_blank" rel="noreferrer" className="onyx-text-link">Consultar condições <ArrowUpRight className="size-4" /></a>}
                </>
              ) : <p>As condições estarão disponíveis quando houver veículos no estoque.</p>}
            </article>
          </section>
          <section id="sobre" className="onyx-about">
            <div><span className="onyx-eyebrow"><Store className="size-3.5" /> Sobre a loja</span><Rich as="h2" html={copy.aboutTitle} text={`Conheça a ${store.displayName}`} /><Rich as="p" html={copy.aboutDescription} text={store.content.description || 'Entre em contato com a equipe para conhecer mais sobre a loja e o acervo.'} /></div>
            <div id="contato" className="onyx-about-contact">
              <Rich as="h3" html={copy.contactTitle} text={'Fale com a equipe'} />
              <Rich as="p" html={copy.contactDescription} text={`Tire suas dúvidas diretamente com a ${store.displayName}.`} />
              <StoreContactForm store={store} title={copy.contactTitle} description={copy.contactDescription} />
            </div>
          </section>
        </>
      )}

      <footer className="onyx-footer"><Link href={`${basePath}/#inicio`}>{store.displayName}</Link><span>© {new Date().getFullYear()} {store.displayName}. Todos os direitos reservados.</span><span>Vitrine por RevendaWebCar</span></footer>
    </main>
  );
}

function OnyxVehicleDetail({ store, vehicle, relatedVehicles, basePath }: VehicleDetailProps) {
  const photos = [...vehicle.photos].sort((first, second) => first.position - second.position);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [downPaymentPercent, setDownPaymentPercent] = useState(30);
  const [financeTerm, setFinanceTerm] = useState(36);
  const [shareMessage, setShareMessage] = useState('');
  const photo = photos[activePhotoIndex]?.url;
  const copy = store.content.storefrontContent ?? {};
  const contactLink = whatsappHref(store, `Olá, ${store.displayName}! Tenho interesse no ${vehicle.brand} ${vehicle.model} ${vehicle.year}.`);
  const financingLink = whatsappHref(store, `Olá, ${store.displayName}! Gostaria de consultar condições para o ${vehicle.brand} ${vehicle.model} ${vehicle.year}, anunciado por ${currency(vehicle.price)}.`);
  const downPaymentAmount = vehicle.price * downPaymentPercent / 100;
  const financeBalance = vehicle.price - downPaymentAmount;
  const specifications = [
    ['Ano / modelo', `${vehicle.year} / ${vehicle.modelYear}`],
    ['Quilometragem', `${Number(vehicle.mileage).toLocaleString('pt-BR')} km`],
    ['Combustível', fuelLabel(vehicle.characteristics.fuelType)],
    ['Câmbio', transmissionLabel(vehicle.characteristics.transmission)],
    ['Cor', vehicle.characteristics.color],
    ['Motor', vehicle.characteristics.engine],
    ['Portas', vehicle.characteristics.doors ? String(vehicle.characteristics.doors) : null],
  ].filter((item): item is [string, string] => Boolean(item[1]));
  const changePhoto = (offset: number) => setActivePhotoIndex(current => (current + offset + photos.length) % photos.length);
  const shareVehicle = async () => {
    try {
      if (navigator.share) await navigator.share({ title: `${vehicle.brand} ${vehicle.model}`, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setShareMessage('Link copiado');
        window.setTimeout(() => setShareMessage(''), 2200);
      }
    } catch {
      setShareMessage('Não foi possível compartilhar o link.');
    }
  };

  return (
    <main className="storefront storefront-onyx" style={storeStyle(store)}>
      <StoreHeader store={store} basePath={basePath} appearance="onyx" />
      <div className="onyx-detail-shell">
        <div className="onyx-detail-utility">
          <Link href={`${basePath}/#estoque`} className="onyx-text-link"><ArrowLeft className="size-4" /> Voltar ao showroom</Link>
          <div><span className="onyx-status-badge"><ShieldCheck className="size-3.5" /> Disponível para consulta</span><button type="button" className="onyx-icon-button" onClick={shareVehicle} aria-label="Compartilhar veículo" title="Compartilhar veículo"><Share2 className="size-4" /></button>{shareMessage && <span role="status">{shareMessage}</span>}</div>
        </div>

        <section className="onyx-vehicle-heading">
          <div><span className="onyx-eyebrow">{vehicle.brand} · {vehicle.year}/{vehicle.modelYear}</span><h1>{vehicle.model} <span>{vehicle.version}</span></h1></div>
          <div className="onyx-heading-spec"><span>Quilometragem</span><strong>{Number(vehicle.mileage).toLocaleString('pt-BR')} km</strong></div>
          <div className="onyx-heading-spec"><span>Acabamento</span><strong>{vehicle.characteristics.color}</strong></div>
        </section>

        <section className="onyx-gallery" aria-label={`Fotos de ${vehicle.brand} ${vehicle.model}`}>
          <div className={`onyx-gallery-stage${photo ? '' : ' onyx-gallery-stage--empty'}`} role="group" aria-label={`${vehicle.brand} ${vehicle.model}${photo ? `, foto ${activePhotoIndex + 1} de ${photos.length}` : ', sem fotos cadastradas'}`} style={photo ? { backgroundImage: `linear-gradient(0deg, rgba(5,7,10,.7), transparent 50%), url("${photo}")` } : undefined}>
            {!photo && <CarFront className="size-16" />}
            {photos.length > 1 && <><button type="button" onClick={() => changePhoto(-1)} aria-label="Foto anterior"><ChevronLeft className="size-5" /></button><button type="button" onClick={() => changePhoto(1)} aria-label="Próxima foto"><ChevronRight className="size-5" /></button></>}
            <span className="onyx-gallery-count">{photos.length ? `Foto ${activePhotoIndex + 1} de ${photos.length}` : 'Fotos não cadastradas'}</span>
          </div>
          {photos.length > 1 && <div className="onyx-gallery-thumbnails" aria-label="Fotos do veículo">{photos.map((item, index) => <button key={`${item.position}-${item.url}`} type="button" aria-label={`Ver foto ${index + 1}`} aria-pressed={activePhotoIndex === index} className={activePhotoIndex === index ? 'active' : ''} onClick={() => setActivePhotoIndex(index)}><span style={{ backgroundImage: `url("${item.url}")` }} /></button>)}</div>}
        </section>

        <section className="onyx-detail-columns">
          <div className="onyx-detail-information">
            <article className="onyx-detail-panel">
              <span className="onyx-eyebrow"><Gauge className="size-3.5" /> Informações do veículo</span>
              <h2>Especificações</h2>
              <dl className="onyx-specification-grid">{specifications.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            </article>
            {vehicle.description && <article className="onyx-detail-panel"><span className="onyx-eyebrow">Detalhes</span><h2>Sobre este veículo</h2><p>{vehicle.description}</p></article>}
          </div>
          <aside className="onyx-purchase-column">
            <article className="onyx-purchase-panel">
              <span className="onyx-eyebrow">Valor anunciado</span><strong className="onyx-price">{currency(vehicle.price)}</strong>
              {contactLink ? <a href={contactLink} target="_blank" rel="noreferrer" className="onyx-button-primary"><MessageCircle className="size-4" /> Falar no WhatsApp</a> : <a href={store.content.phone ? `tel:${store.content.phone.replace(/[^\d+]/g, '')}` : `${basePath}/#contato`} className="onyx-button-primary"><Phone className="size-4" /> Fale com a loja</a>}
              <Rich as="p" html={copy.vehicleContactNote} text={'Consulte disponibilidade e condições diretamente com a loja.'} />
            </article>
            <article className="onyx-detail-panel onyx-detail-finance">
              <span className="onyx-eyebrow"><Calculator className="size-3.5" /> Simulação de referência</span>
              <label className="onyx-range-label">Entrada ({downPaymentPercent}%) · {currency(downPaymentAmount)}<input type="range" min="0" max="80" step="5" value={downPaymentPercent} onChange={event => setDownPaymentPercent(Number(event.target.value))} /></label>
              <div className="onyx-term-selector" role="group" aria-label="Prazo para cálculo de referência">{[24, 36, 48].map(term => <button key={term} type="button" aria-pressed={financeTerm === term} onClick={() => setFinanceTerm(term)}>{term} meses</button>)}</div>
              <strong className="onyx-monthly-estimate">{currency(financeBalance / financeTerm)} <small>/ mês sem juros</small></strong>
              <Rich as="p" className="onyx-disclaimer" html={copy.financeDisclaimer} text={'Estimativa sem juros ou taxas. Não representa proposta ou aprovação de financiamento.'} />
              {financingLink && <a href={financingLink} target="_blank" rel="noreferrer" className="onyx-text-link">Consultar condições <ArrowUpRight className="size-4" /></a>}
            </article>
            <article className="onyx-detail-panel onyx-dealer-card"><span className="onyx-eyebrow">Atendimento</span><h2>{store.displayName}</h2>{store.content.phone && <a href={`tel:${store.content.phone.replace(/[^\d+]/g, '')}`}><Phone className="size-4" /> {formatPhone(store.content.phone)}</a>}<StoreContactForm store={store} vehicleSlug={vehicle.slug} title={copy.contactTitle} description={copy.contactDescription} /></article>
          </aside>
        </section>

        {relatedVehicles.length > 0 && <section className="onyx-related"><div className="onyx-section-heading"><div><span className="onyx-eyebrow">Outras opções</span><h2>Mais veículos do acervo</h2></div><Link href={`${basePath}/#estoque`} className="onyx-text-link">Ver acervo completo <ArrowRight className="size-4" /></Link></div><div className="onyx-related-grid">{relatedVehicles.map(item => <VehicleCard key={item.slug} vehicle={item} basePath={basePath} />)}</div></section>}
      </div>
      <footer className="onyx-footer"><Link href={`${basePath}/#inicio`}>{store.displayName}</Link><span>© {new Date().getFullYear()} {store.displayName}. Todos os direitos reservados.</span><span>Vitrine por RevendaWebCar</span></footer>
    </main>
  );
}

export function Showroom(props: ShowroomProps) {
  const storefront = props.store.branding.themeName === 'onyx'
    ? <OnyxShowroom {...props} />
    : <StandardShowroom {...props} />;
  return <>{storefront}<ChatWidget store={props.store} basePath={props.basePath} /></>;
}

export function StorefrontVehicleDetail(props: VehicleDetailProps) {
  const storefront = props.store.branding.themeName === 'onyx'
    ? <OnyxVehicleDetail {...props} />
    : <StandardStorefrontVehicleDetail {...props} />;
  return <>{storefront}<ChatWidget store={props.store} basePath={props.basePath} /></>;
}

export function StorefrontPreview() {
  const [slug, setSlug] = useState('');
  const router = useRouter();
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = slug.trim().toLowerCase();
    if (normalized) router.push(`/preview/${encodeURIComponent(normalized)}`);
  };

  return (
    <main className="preview-gate">
      <div className="preview-gate-content">
        <span className="preview-gate-icon"><Store className="size-6" /></span>
        <span className="section-eyebrow">Vitrine imobiliária</span>
        <h1>Prévia de uma imobiliária</h1>
        <p>Informe o slug da imobiliária para abrir sua vitrine de imóveis.</p>
        <form onSubmit={submit} className="preview-gate-form">
          <input value={slug} onChange={event => setSlug(event.target.value)} placeholder="ex.: loja-matriz" aria-label="Slug da revenda" required />
          <button type="submit" className="button-primary">Abrir <ArrowRight className="size-4" /></button>
        </form>
      </div>
    </main>
  );
}
