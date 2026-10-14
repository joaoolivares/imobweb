'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'branding' | 'domain' | 'seo'>('branding');
  const router = useRouter();

  const handleTabChange = (tab: 'branding' | 'domain' | 'seo') => {
    setActiveTab(tab);
  };

  const handleNavigate = (path: string) => {
    router.push(`/settings/${path}`);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-muted-foreground mt-2">
          Gerencie a identidade visual, domínio e SEO da sua loja
        </p>
      </div>

      <div className="border rounded-lg p-4 mb-6">
        <h2 className="text-lg font-medium mb-4">Configurações</h2>
        <div className="flex space-x-4">
          <Button
            onClick={() => handleNavigate('branding')}
            variant={activeTab === 'branding' ? 'outline' : 'ghost'}
          >
            Branding
          </Button>
          <Button
            onClick={() => handleNavigate('domain')}
            variant={activeTab === 'domain' ? 'outline' : 'ghost'}
          >
            Domínio
          </Button>
          <Button
            onClick={() => handleNavigate('seo')}
            variant={activeTab === 'seo' ? 'outline' : 'ghost'}
          >
            SEO
          </Button>
        </div>
      </div>

      {activeTab === 'branding' && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Configure a identidade visual da sua loja incluindo logotipo, favicon,
            cores, tipografia e muito mais.
          </p>
          <Button
            onClick={() => handleNavigate('branding')}
            variant="outline"
          >
            Ir para Configurações de Branding
          </Button>
        </div>
      )}

      {activeTab === 'domain' && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Configure os domínios da sua loja, incluindo SSL, redirecionamentos e CDN.
          </p>
          <Button
            onClick={() => handleNavigate('domain')}
            variant="outline"
          >
            Ir para Configurações de Domínio
          </Button>
        </div>
      )}

      {activeTab === 'seo' && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Otimize sua loja para mecanismos de busca e redes sociais com configurações
            avançadas de SEO.
          </p>
          <Button
            onClick={() => handleNavigate('seo')}
            variant="outline"
          >
            Ir para Configurações de SEO
          </Button>
        </div>
      )}
    </div>
  );
}