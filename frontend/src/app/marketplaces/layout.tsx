import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Marketplace Management',
  description: 'Manage marketplace connections and vehicle publications',
  openGraph: {
    title: 'Marketplace Management',
    description: 'Manage marketplace connections and vehicle publications',
    images: [{ url: '/default-vehicle.jpg' }],
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Marketplace Management',
    description: 'Manage marketplace connections and vehicle publications',
    images: ['/default-vehicle.jpg'],
  },
};

export default function MarketplacesLayout({ children }: { children: React.ReactNode }) {
  return children;
}