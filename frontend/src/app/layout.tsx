import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from '@/lib/theme-provider';
import { AuthWrapper } from '@/components/AuthWrapper';

export const metadata: Metadata = {
  title: "Revenda Web Car",
  description: "Sistema de revenda de carros online",
  icons: {
    icon: '/brand-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <AuthWrapper>{children}</AuthWrapper>
        </ThemeProvider>
      </body>
    </html>
  );
}
