import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vitrine',
  description: 'Encontre veículos disponíveis.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className="min-h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
