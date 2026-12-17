import Link from 'next/link';
import { Building2, MapPin, Search } from 'lucide-react';
import {
  StoreContactForm,
  StorefrontLayout,
  StorefrontProperty,
  storeStyle,
} from './storefront-ui';
import type { StorefrontPropertyFilters } from '@/lib/storefront-api';

export interface PropertySearchValues {
  page: string;
  propertyType: string;
  transactionType: string;
  city: string;
  neighborhood: string;
  search: string;
  minPrice: string;
  maxPrice: string;
  minBedrooms: string;
  minArea: string;
}

export type PropertySearchParams = Record<string, string | string[] | undefined>;

const PROPERTY_TYPES: StorefrontProperty['propertyType'][] = [
  'APARTMENT',
  'HOUSE',
  'LAND',
  'COMMERCIAL',
  'RURAL',
  'OTHER',
];

const PROPERTY_TYPE_LABELS: Record<StorefrontProperty['propertyType'], string> = {
  APARTMENT: 'Apartamento',
  HOUSE: 'Casa',
  LAND: 'Terreno',
  COMMERCIAL: 'Comercial',
  RURAL: 'Rural',
  OTHER: 'Outro',
};

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function positiveNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function parsePropertySearchParams(search: PropertySearchParams): {
  values: PropertySearchValues;
  filters: StorefrontPropertyFilters;
} {
  const raw = {
    page: firstValue(search.page),
    propertyType: firstValue(search.propertyType),
    transactionType: firstValue(search.transactionType),
    city: firstValue(search.city).trim(),
    neighborhood: firstValue(search.neighborhood).trim(),
    search: firstValue(search.search).trim(),
    minPrice: firstValue(search.minPrice),
    maxPrice: firstValue(search.maxPrice),
    minBedrooms: firstValue(search.minBedrooms),
    minArea: firstValue(search.minArea),
  };
  const minimumPrice = positiveNumber(raw.minPrice);
  const maximumPrice = positiveNumber(raw.maxPrice);
  const minimumBedrooms = positiveNumber(raw.minBedrooms);
  const minimumArea = positiveNumber(raw.minArea);
  const page = positiveNumber(raw.page);
  const propertyType = PROPERTY_TYPES.find(type => type === raw.propertyType);
  const transactionType = raw.transactionType === 'SALE' || raw.transactionType === 'RENT'
    ? raw.transactionType
    : undefined;

  return {
    values: raw,
    filters: {
      ...(propertyType ? { propertyType } : {}),
      ...(transactionType ? { transactionType } : {}),
      ...(raw.city ? { city: raw.city } : {}),
      ...(raw.neighborhood ? { neighborhood: raw.neighborhood } : {}),
      ...(raw.search ? { search: raw.search } : {}),
      ...(minimumPrice !== undefined ? { minPrice: Math.round(minimumPrice * 100) } : {}),
      ...(maximumPrice !== undefined ? { maxPrice: Math.round(maximumPrice * 100) } : {}),
      ...(minimumBedrooms !== undefined ? { minBedrooms: Math.floor(minimumBedrooms) } : {}),
      ...(minimumArea !== undefined ? { minArea: minimumArea } : {}),
      ...(page !== undefined ? { page: Math.max(1, Math.floor(page)) } : {}),
      limit: 24,
    },
  };
}

function currency(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

function location(property: StorefrontProperty): string {
  return [property.neighborhood, property.city, property.state].filter(Boolean).join(' · ');
}

function PropertyCard({ property, basePath }: { property: StorefrontProperty; basePath: string }) {
  const photo = property.photos[0]?.url;
  const place = location(property);
  return (
    <Link
      href={`${basePath}/imoveis/${encodeURIComponent(property.slug)}`}
      className="property-card"
      aria-label={`Ver imóvel: ${property.title}`}
    >
      <div
        className={`property-card-photo${photo ? '' : ' property-card-photo-empty'}`}
        role="img"
        aria-label={photo ? `Foto de ${property.title}` : 'Imóvel sem foto'}
        style={photo ? { backgroundImage: `url("${photo}")` } : undefined}
      >
        {!photo && <Building2 className="size-10" aria-hidden="true" />}
        <span className="property-card-type">{PROPERTY_TYPE_LABELS[property.propertyType]}</span>
      </div>
      <div className="property-card-content">
        <span className="property-card-transaction">
          {property.transactionType === 'RENT' ? 'Para alugar' : 'À venda'}
        </span>
        <h2>{property.title}</h2>
        {place && <p className="property-card-location"><MapPin className="size-4" />{place}</p>}
        <strong>{currency(property.price)}{property.transactionType === 'RENT' ? ' / mês' : ''}</strong>
        <div className="property-card-facts">
          {property.areaM2 !== null && <span>{property.areaM2} m²</span>}
          {property.bedrooms > 0 && <span>{property.bedrooms} quartos</span>}
          {property.bathrooms > 0 && <span>{property.bathrooms} banheiros</span>}
          {property.parkingSpaces > 0 && <span>{property.parkingSpaces} vagas</span>}
        </div>
      </div>
    </Link>
  );
}

function PropertyStoreHeader({
  store,
  basePath,
}: {
  store: StorefrontLayout;
  basePath: string;
}) {
  return (
    <header className="store-header property-store-header">
      <Link href={`${basePath}/#inicio`} className="store-brand" aria-label={`Início: ${store.displayName}`}>
        {store.branding.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={store.branding.logoUrl} alt={`Logotipo de ${store.displayName}`} className="store-logo-image" />
        ) : (
          <span className="store-logo-fallback"><Building2 className="size-5" /></span>
        )}
        {!store.branding.logoUrl && <span className="store-brand-name">{store.displayName}</span>}
      </Link>
      <nav className="store-nav" aria-label="Navegação da imobiliária">
        <Link href={`${basePath}/imoveis`}>Imóveis</Link>
        <Link href={`${basePath}/#sobre`}>A imobiliária</Link>
        <Link href={`${basePath}/#contato`}>Contato</Link>
      </nav>
      <a className="store-contact-link" href={`${basePath}/#contato`}>Fale com um corretor</a>
    </header>
  );
}

export function PropertyStorefront({
  store,
  properties,
  total,
  page,
  totalPages,
  filters,
  basePath,
  searchPath,
}: {
  store: StorefrontLayout;
  properties: StorefrontProperty[];
  total: number;
  page: number;
  totalPages: number;
  filters: PropertySearchValues;
  basePath: string;
  searchPath: string;
}) {
  const storefrontContent = store.content.storefrontContent;
  const heroTitle = storefrontContent?.heroTitle || `Encontre seu próximo imóvel em ${store.displayName}`;
  const heroDescription =
    storefrontContent?.heroDescription || store.content.description || 'Imóveis selecionados para você viver ou investir.';

  return (
    <main className="storefront property-storefront" style={storeStyle(store)}>
      <PropertyStoreHeader store={store} basePath={basePath} />
      <section className="property-hero" id="inicio">
        <div className="property-hero-content">
          <span className="showroom-eyebrow">Imóveis para comprar e alugar</span>
          <h1>{heroTitle}</h1>
          <p>{heroDescription}</p>
          <a href="#imoveis" className="button-primary property-hero-button">Explorar imóveis</a>
        </div>
      </section>

      <section className="property-listing-section" id="imoveis">
        <div className="property-section-heading">
          <div>
            <span className="section-eyebrow">Nossa carteira</span>
            <h2>{storefrontContent?.inventoryTitle || 'Imóveis disponíveis'}</h2>
            <p>{storefrontContent?.inventoryDescription || `${total} ${total === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}`}</p>
          </div>
        </div>
        <form action={searchPath} method="get" className="property-filters" aria-label="Filtrar imóveis">
          <label>
            Buscar
            <span className="property-search-input">
              <Search className="size-4" aria-hidden="true" />
              <input name="search" defaultValue={filters.search} placeholder="Bairro, cidade ou característica" />
            </span>
          </label>
          <label>
            Tipo
            <select name="propertyType" defaultValue={filters.propertyType}>
              <option value="">Todos</option>
              {PROPERTY_TYPES.map(type => <option key={type} value={type}>{PROPERTY_TYPE_LABELS[type]}</option>)}
            </select>
          </label>
          <label>
            Finalidade
            <select name="transactionType" defaultValue={filters.transactionType}>
              <option value="">Comprar ou alugar</option>
              <option value="SALE">Comprar</option>
              <option value="RENT">Alugar</option>
            </select>
          </label>
          <label>
            Cidade
            <input name="city" defaultValue={filters.city} placeholder="Cidade" />
          </label>
          <label>
            Bairro
            <input name="neighborhood" defaultValue={filters.neighborhood} placeholder="Bairro" />
          </label>
          <label>
            Preço mínimo (R$)
            <input name="minPrice" type="number" min="0" step="1000" defaultValue={filters.minPrice} />
          </label>
          <label>
            Preço máximo (R$)
            <input name="maxPrice" type="number" min="0" step="1000" defaultValue={filters.maxPrice} />
          </label>
          <label>
            Quartos (mínimo)
            <input name="minBedrooms" type="number" min="0" step="1" defaultValue={filters.minBedrooms} />
          </label>
          <label>
            Área mínima (m²)
            <input name="minArea" type="number" min="0" step="1" defaultValue={filters.minArea} />
          </label>
          <button type="submit" className="button-primary">Buscar imóveis</button>
        </form>

        {properties.length ? (
          <div className="property-grid">
            {properties.map(property => (
              <PropertyCard key={property.slug} property={property} basePath={basePath} />
            ))}
          </div>
        ) : (
          <div className="property-empty-state">
            <Building2 className="size-8" aria-hidden="true" />
            <h3>Nenhum imóvel encontrado</h3>
            <p>Experimente ajustar os filtros ou fale com a equipe da imobiliária.</p>
            <a href="#contato" className="button-primary">Falar com um corretor</a>
          </div>
        )}
        {totalPages > 1 && (
          <nav className="property-pagination" aria-label="Paginação dos imóveis">
            {page > 1 ? (
              <Link href={paginationHref(searchPath, filters, page - 1)} rel="prev">Anterior</Link>
            ) : <span aria-disabled="true">Anterior</span>}
            <span>Página {page} de {totalPages}</span>
            {page < totalPages ? (
              <Link href={paginationHref(searchPath, filters, page + 1)} rel="next">Próxima</Link>
            ) : <span aria-disabled="true">Próxima</span>}
          </nav>
        )}

        {store.content.storefrontContent?.aboutDescription && (
          <section className="property-about" id="sobre">
            <span className="section-eyebrow">{store.content.storefrontContent.aboutTitle || 'Sobre nós'}</span>
            <p>{store.content.storefrontContent.aboutDescription}</p>
          </section>
        )}
        <section className="property-contact-section" id="contato">
          <div>
            <span className="section-eyebrow">Atendimento imobiliário</span>
            <h2>{store.content.storefrontContent?.contactTitle || 'Vamos encontrar o imóvel ideal?'}</h2>
            <p>{store.content.storefrontContent?.contactDescription || 'Conte o que você procura. Nossa equipe entrará em contato.'}</p>
          </div>
          <StoreContactForm store={store} />
        </section>
      </section>
      <footer className="property-store-footer">
        <span>{store.displayName}</span>
        <span>© {new Date().getFullYear()} {store.displayName}</span>
      </footer>
    </main>
  );
}

function paginationHref(searchPath: string, filters: PropertySearchValues, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  params.set('page', String(page));
  return `${searchPath}?${params.toString()}`;
}

export function PropertyDetailPage({
  store,
  property,
  relatedProperties,
  basePath,
}: {
  store: StorefrontLayout;
  property: StorefrontProperty;
  relatedProperties: StorefrontProperty[];
  basePath: string;
}) {
  const place = location(property);
  const photo = property.photos[0]?.url;
  return (
    <main className="storefront property-storefront" style={storeStyle(store)}>
      <PropertyStoreHeader store={store} basePath={basePath} />
      <article className="property-detail-page">
        <Link href={`${basePath}/imoveis`} className="property-back-link">← Voltar aos imóveis</Link>
        <div className="property-detail-heading">
          <div>
            <span className="property-card-transaction">
              {property.transactionType === 'RENT' ? 'Para alugar' : 'À venda'} · {PROPERTY_TYPE_LABELS[property.propertyType]}
            </span>
            <h1>{property.title}</h1>
            {place && <p className="property-card-location"><MapPin className="size-4" />{place}</p>}
          </div>
          <strong>{currency(property.price)}{property.transactionType === 'RENT' ? ' / mês' : ''}</strong>
        </div>
        <div className={`property-gallery${property.photos.length <= 1 ? ' property-gallery-single' : ''}`}>
          <div
            className={`property-gallery-main${photo ? '' : ' property-card-photo-empty'}`}
            role="img"
            aria-label={photo ? `Foto principal de ${property.title}` : 'Imóvel sem foto'}
            style={photo ? { backgroundImage: `url("${photo}")` } : undefined}
          >
            {!photo && <Building2 className="size-12" aria-hidden="true" />}
          </div>
          {property.photos.slice(1).map((item, index) => (
            <div
              key={`${item.url}-${item.position}`}
              className="property-gallery-thumb"
              role="img"
              aria-label={`Foto ${index + 2} de ${property.title}`}
              style={{ backgroundImage: `url("${item.url}")` }}
            />
          ))}
        </div>
        <div className="property-detail-columns">
          <section className="property-detail-information">
            <div className="property-facts">
              {property.areaM2 !== null && <div><strong>{property.areaM2} m²</strong><span>Área</span></div>}
              <div><strong>{property.bedrooms}</strong><span>Quartos</span></div>
              <div><strong>{property.bathrooms}</strong><span>Banheiros</span></div>
              <div><strong>{property.parkingSpaces}</strong><span>Vagas</span></div>
            </div>
            {property.description && (
              <section className="property-description">
                <h2>Sobre este imóvel</h2>
                <p>{property.description}</p>
              </section>
            )}
          </section>
          <aside className="property-contact-panel" id="contato">
            <h2>Tenho interesse</h2>
            <p>Um corretor da {store.displayName} pode ajudar com este imóvel.</p>
            <StoreContactForm
              store={store}
              propertySlug={property.slug}
              title="Fale sobre este imóvel"
              description="Envie seus dados para receber mais informações ou agendar uma visita."
            />
          </aside>
        </div>
        {relatedProperties.length > 0 && (
          <section className="property-related">
            <div className="property-section-heading">
              <div><span className="section-eyebrow">Outras opções</span><h2>Imóveis que podem interessar</h2></div>
              <Link href={`${basePath}/imoveis`} className="property-see-all">Ver todos</Link>
            </div>
            <div className="property-grid">
              {relatedProperties.map(item => (
                <PropertyCard key={item.slug} property={item} basePath={basePath} />
              ))}
            </div>
          </section>
        )}
      </article>
      <footer className="property-store-footer">
        <Link href={`${basePath}/#inicio`}>{store.displayName}</Link>
        <span>© {new Date().getFullYear()} {store.displayName}</span>
      </footer>
    </main>
  );
}
