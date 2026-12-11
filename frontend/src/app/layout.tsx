import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from '@/lib/theme-provider';
import { AuthWrapper } from '@/components/AuthWrapper';

export const metadata: Metadata = {
  title: "ImobWeb",
  description: "Gestão de imóveis para imobiliárias e corretores",
  icons: {
    icon: '/imobweb-icon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <ThemeProvider>
          <AuthWrapper>{children}</AuthWrapper>
        </ThemeProvider>
      </body>
    </html>
  );
}
