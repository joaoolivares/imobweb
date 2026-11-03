'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { List } from '@/components/ui/list';
import { ListItem } from '@/components/ui/list-item';
import { Search, CircleHelp, ShieldCheck, FileText, Medal, Image as ImageIcon, X, Globe, ChartNoAxesCombined } from 'lucide-react';

interface SEOSettings {
  siteTitle: string;
  siteDescription: string;
  siteKeywords: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: string;
  twitterSite: string;
  structuredData: boolean;
  sitemapEnabled: boolean;
  robotsTxt: string;
  googleAnalytics: string;
  googleSearchConsole: string;
  facebookPixel: string;
}

export default function SettingsSeoPage() {
  const [settings, setSettings] = useState<SEOSettings>({
    siteTitle: 'RevendaWebCar - Mercado de Veículos',
    siteDescription: 'Plataforma líder para compra e venda de veículos com qualidade garantida',
    siteKeywords: ['carros', 'veículos', 'usados', 'seminovos', 'compra', 'venda'],
    ogTitle: 'RevendaWebCar - Encontre seu veículo ideal',
    ogDescription: 'Milhares de veículos verificados com preços justos e condições especiais',
    ogImage: '',
    twitterCard: 'summary_large_image',
    twitterSite: '@revendawebcar',
    structuredData: true,
    sitemapEnabled: true,
    robotsTxt: `User-agent: *
Allow: /

Sitemap: https://loja.revendawebcar.com.br/sitemap.xml`,
    googleAnalytics: '',
    googleSearchConsole: '',
    facebookPixel: ''
  });

  const [isSaving, setIsSaving] = useState(false);
  const previewURL = 'https://loja.revendawebcar.com.br';

  const handleChange = (
    field: keyof SEOSettings,
    value: string | string[] | boolean | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setSettings(prev => {
      if (field === 'siteKeywords') {
        if (typeof value === 'string') {
          // Handle comma-separated list input
          const keywords = value
            .split(',')
            .map(k => k.trim())
            .filter(k => k.length > 0);
          return { ...prev, siteKeywords: keywords };
        }
        return { ...prev, siteKeywords: value as string[] };
      }
      const newValue = typeof value === 'string' || typeof value === 'boolean'
        ? value
        : (value as React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>).target.value;
      return { ...prev, [field]: newValue as SEOSettings[keyof SEOSettings] };
    });
  };

  const handleAddKeyword = () => {
    const keyword = prompt('Digite uma palavra-chave para adicionar');
    if (keyword && keyword.trim()) {
      setSettings(prev => ({
        ...prev,
        siteKeywords: [...prev.siteKeywords, keyword.trim()]
      }));
    }
  };

  const handleRemoveKeyword = (index: number) => {
    setSettings(prev => ({
      ...prev,
      siteKeywords: prev.siteKeywords.filter((_, i) => i !== index)
    }));
  };

  const handlePreview = () => {
    // Generate a preview of how the page would look in search results
    alert(`
    Título: ${settings.siteTitle}
    Descrição: ${settings.siteDescription}
    URL: ${previewURL}

    Esta é uma simulação de como sua página aparecerá nos resultados de busca.
    `);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // In a real app, you would save to backend
      await new Promise(resolve => setTimeout(resolve, 1500));

      alert('Configurações de SEO salvas com sucesso!');
    } catch {
      alert('Erro ao salvar configurações de SEO');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 py-2">
      <header className="flex flex-col gap-2 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">Configurações gerais</span>
          <h2 className="mt-2 text-xl font-semibold tracking-tight">SEO</h2>
          <p className="mt-1 text-sm text-muted-foreground">Otimize a apresentação da loja nos mecanismos de busca e redes sociais.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
        {/* Basic SEO */}
        <Card className="border-border/70 bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" />Configurações Básicas de SEO</CardTitle>
            <CardDescription>
              Título, descrição e palavras-chave para mecanismos de busca
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="site-title">Título do Site</Label>
              <Input
                id="site-title"
                placeholder="Ex: RevendaWebCar - Mercado de Veículos"
                value={settings.siteTitle}
                onChange={(e) => handleChange('siteTitle', e)}
                maxLength={60}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Máximo recomendado: 60 caracteres
              </p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="site-description">Descrição do Site</Label>
              <Textarea
                id="site-description"
                placeholder="Ex: Plataforma líder para compra e venda de veículos com qualidade garantida"
                value={settings.siteDescription}
                onChange={(e) => handleChange('siteDescription', e)}
                rows={3}
                maxLength={160}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Máximo recomendado: 160 caracteres
              </p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="site-keywords">Palavras-chave</Label>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {settings.siteKeywords.map((keyword, index) => (
                    <span key={index} className="bg-muted/50 px-3 py-1 rounded text-xs font-medium">
                      {keyword}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveKeyword(index)}
                        className="ml-2 h-5 w-5"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </span>
                  ))}
                  <Button
                    variant="secondary"
                    onClick={handleAddKeyword}
                  >
                    Adicionar Palavra-chave
                  </Button>
                </div>
                <input
                  type="text"
                  placeholder="Digite uma palavra-chave e pressione Enter"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleAddKeyword();
                    }
                  }}
                  className="w-full mt-2"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Use palavras-chave relevantes que seus clientes usam para buscar veículos
              </p>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={handlePreview}
              variant="secondary"
            >
              Visualizar no Google
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="ml-2"
            >
              {isSaving ? 'Salvando...' : 'Salvar Configurações Básicas'}
            </Button>
          </CardFooter>
        </Card>

        {/* Social Media */}
        <Card className="border-border/70 bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><span className="size-2 rounded-full bg-secondary" />Configurações de Redes Sociais</CardTitle>
            <CardDescription>
              Open Graph e Twitter Cards para compartilhamento em redes sociais
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="og-title">Título OG</Label>
              <Input
                id="og-title"
                placeholder="Ex: RevendaWebCar - Encontre seu veículo ideal"
                value={settings.ogTitle}
                onChange={(e) => handleChange('ogTitle', e)}
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="og-description">Descrição OG</Label>
              <Textarea
                id="og-description"
                placeholder="Ex: Milhares de veículos verificados com preços justos e condições especiais"
                value={settings.ogDescription}
                onChange={(e) => handleChange('ogDescription', e)}
                rows={3}
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="og-image">Imagem OG</Label>
              <div className="flex items-center space-x-3">
                <Input
                  id="og-image"
                  placeholder="URL da imagem para compartilhamento"
                  value={settings.ogImage}
                  onChange={(e) => handleChange('ogImage', e)}
                />
                <Button variant="secondary" size="icon">
                  <ImageIcon className="h-4 w-4" />
                </Button>
              </div>
              {settings.ogImage && (
                <div className="mt-2">
                  <img src={settings.ogImage} alt="Prévia da imagem de compartilhamento" className="max-w-xs h-auto border rounded" />
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Recomendado: 1200x630px para melhor exibição no Facebook e LinkedIn
              </p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="twitter-card">Twitter Card</Label>
              <Select
                value={settings.twitterCard}
                onValueChange={(v) => handleChange('twitterCard', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo de card" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="summary">Summary</SelectItem>
                  <SelectItem value="summary_large_image">Summary Large Image</SelectItem>
                  <SelectItem value="app">App</SelectItem>
                  <SelectItem value="player">Player</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label htmlFor="twitter-site">Twitter Site</Label>
              <Input
                id="twitter-site"
                placeholder="Ex: @revendawebcar"
                value={settings.twitterSite}
                onChange={(e) => handleChange('twitterSite', e)}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="ml-2"
            >
              {isSaving ? 'Salvando...' : 'Salvar Configurações Sociais'}
            </Button>
          </CardFooter>
        </Card>

        {/* Technical SEO */}
        <Card className="border-border/70 bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><span className="size-2 rounded-full bg-accent" />Configurações Técnicas de SEO</CardTitle>
            <CardDescription>
              Sitemap, robots.txt, dados estruturados e integrações de analytics
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" />Dados Estruturados (Schema.org)</Label>
              <div className="flex items-center">
                <Switch
                  checked={settings.structuredData}
                  onCheckedChange={(checked) => handleChange('structuredData', checked)}
                />
                <span className="ml-3">
                  {settings.structuredData ? 'Habilitado' : 'Desabilitado'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Habilite dados estruturados para melhorar a exibição nos resultados de busca com rich snippets
              </p>
            </div>

            <div className="space-y-3">
              <Label>Sitemap XML</Label>
              <div className="flex items-center">
                <Switch
                  checked={settings.sitemapEnabled}
                  onCheckedChange={(checked) => handleChange('sitemapEnabled', checked)}
                />
                <span className="ml-3">
                  {settings.sitemapEnabled ? 'Habilitado' : 'Desabilitado'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Sitemap automático gerado em /sitemap.xml
              </p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="robots-txt" className="flex items-center gap-2"><FileText className="size-4 text-primary" />robots.txt</Label>
              <Textarea
                id="robots-txt"
                placeholder="User-agent: *
Allow: /

Sitemap: https://loja.revendawebcar.com.br/sitemap.xml"
                value={settings.robotsTxt}
                onChange={(e) => handleChange('robotsTxt', e)}
                rows={6}
                className="font-mono"
              />
            </div>

            <div className="space-y-4">
              <h3 className="flex items-center gap-2 font-medium"><ChartNoAxesCombined className="size-4 text-primary" />Integrações de Analytics</h3>
              <div className="space-y-3">
                <Label htmlFor="google-analytics">Google Analytics ID</Label>
                <Input
                  id="google-analytics"
                  placeholder="Ex: G-XXXXXXXXXX ou UA-XXXXXXXX-X"
                  value={settings.googleAnalytics}
                  onChange={(e) => handleChange('googleAnalytics', e)}
                />
              </div>

              <div className="space-y-3">
                <Label htmlFor="google-search-console">Google Search Console</Label>
                <Input
                  id="google-search-console"
                  placeholder="ID de verificação do Search Console"
                  value={settings.googleSearchConsole}
                  onChange={(e) => handleChange('googleSearchConsole', e)}
                />
              </div>

              <div className="space-y-3">
                <Label htmlFor="facebook-pixel">Facebook Pixel ID</Label>
                <Input
                  id="facebook-pixel"
                  placeholder="Ex: 123456789012345"
                  value={settings.facebookPixel}
                  onChange={(e) => handleChange('facebookPixel', e)}
                />
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="ml-2"
            >
              {isSaving ? 'Salvando...' : 'Salvar Configurações Técnicas'}
            </Button>
          </CardFooter>
        </Card>

        </div>
        {/* SEO Preview & Tips */}
        <Card className="h-fit border-border/70 bg-card shadow-sm lg:sticky lg:top-24 lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Search className="size-4 text-primary" />Visualização e Dicas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-medium mb-3">Prévia do Resultado de Busca</h3>
              <div className="rounded-md border bg-background p-4">
                <div className="text-blue-600 font-medium mb-1">
                  {settings.siteTitle}
                </div>
                <div className="mb-2 flex items-center gap-1.5 text-sm text-emerald-700">
                  <Globe className="size-3.5" />
                  {previewURL}/
                </div>
                <div className="text-gray-600">
                  {settings.siteDescription}
                </div>
                <div className="mt-3 flex items-center space-x-3 text-xs">
                  <CircleHelp className="h-4 w-4 text-blue-400" />
                  <span>
                    Esta é uma simulação baseada nas configurações acima.
                    Os resultados reais podem variar de acordo com o algoritmo do Google.
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium mb-3">Dicas de SEO para Concessionárias</h3>
              <List>
                <ListItem>
                  <Medal className="h-4 w-4 text-amber-500 mr-3" />
                  <div>
                    <h4 className="font-medium">Palavras-chave locais</h4>
                    <p className="text-sm text-muted-foreground">
                      Inclua sua cidade e região nas palavras-chave (ex: &quot;carros usados São Paulo&quot;)
                    </p>
                  </div>
                </ListItem>
                <ListItem>
                  <Medal className="h-4 w-4 text-amber-500 mr-3" />
                  <div>
                    <h4 className="font-medium">Conteúdo único</h4>
                    <p className="text-sm text-muted-foreground">
                      Evite descrições duplicadas de veículos - cada veículo deve ter uma descrição única
                    </p>
                  </div>
                </ListItem>
                <ListItem>
                  <Medal className="h-4 w-4 text-amber-500 mr-3" />
                  <div>
                    <h4 className="font-medium">Avaliações de clientes</h4>
                    <p className="text-sm text-muted-foreground">
                      Incentive clientes a deixarem avaliações - conteúdo fresco melhora o ranking
                    </p>
                  </div>
                </ListItem>
                <ListItem>
                  <Medal className="h-4 w-4 text-amber-500 mr-3" />
                  <div>
                    <h4 className="font-medium">Velocidade do site</h4>
                    <p className="text-sm text-muted-foreground">
                      Otimize imagens e use cache - sites mais rápidos têm melhor ranking
                    </p>
                  </div>
                </ListItem>
              </List>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="ml-2"
            >
              {isSaving ? 'Salvando...' : 'Salvar Todas as Configurações de SEO'}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}