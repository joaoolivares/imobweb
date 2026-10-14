'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/lib/theme-provider';
import { useAuth } from '@/lib/authContext';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Image as ImageIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface BrandingSettings {
  displayName: string;
  logo: string;
  favicon: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  radius: string;
  themeName: string;
}

export default function SettingsBrandingPage() {
  const { theme, tokens } = useTheme();
  const { fetch: authFetch, user } = useAuth();
  const [settings, setSettings] = useState<BrandingSettings>({
    displayName: '',
    logo: '',
    favicon: '',
    primaryColor: tokens.primary,
    secondaryColor: tokens.secondary,
    accentColor: tokens.accent,
    fontFamily: 'Inter',
    radius: tokens.radius,
    themeName: theme
  });

  const [savedSettings, setSavedSettings] = useState<BrandingSettings>(settings);
  const [previewTheme, setPreviewTheme] = useState<BrandingSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadSettings = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings`);
        if (!response.ok) throw new Error('Não foi possível carregar as configurações da revenda.');
        const result = await response.json();
        const layoutTheme = result.theme && typeof result.theme === 'object' ? result.theme : {};
        const loaded: BrandingSettings = {
          displayName: result.displayName ?? '',
          logo: result.logoUrl ?? '',
          favicon: result.faviconUrl ?? '',
          primaryColor: result.primaryColor ?? tokens.primary,
          secondaryColor: result.secondaryColor ?? tokens.secondary,
          accentColor: result.accentColor ?? tokens.accent,
          fontFamily: typeof layoutTheme.fontFamily === 'string' ? layoutTheme.fontFamily : 'Plus Jakarta Sans',
          radius: typeof layoutTheme.radius === 'string' ? layoutTheme.radius : tokens.radius,
          themeName: typeof layoutTheme.themeName === 'string' ? layoutTheme.themeName : theme,
        };
        if (!cancelled) {
          setSettings(loaded);
          setSavedSettings(loaded);
          setSettingsError(null);
        }
      } catch (cause) {
        if (!cancelled) setSettingsError(cause instanceof Error ? cause.message : 'Erro ao carregar configurações.');
      } finally {
        if (!cancelled) setIsLoadingSettings(false);
      }
    };
    void loadSettings();
    return () => { cancelled = true; };
  }, [authFetch, theme, tokens, user]);

  const handleChange = (
    field: keyof BrandingSettings,
    value: string | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setSettings(prev => {
      const newValue = typeof value === 'string' ? value : (value.target as HTMLInputElement).value;
      return { ...prev, [field]: newValue as BrandingSettings[keyof BrandingSettings] };
    });
  };

  const handlePreview = () => {
    setPreviewTheme(settings);
    setSaveMessage(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSettingsError(null);
    setSaveMessage(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: settings.displayName || undefined,
          logoUrl: settings.logo || undefined,
          faviconUrl: settings.favicon || undefined,
          primaryColor: settings.primaryColor,
          secondaryColor: settings.secondaryColor,
          accentColor: settings.accentColor,
          theme: {
            version: 1,
            themeName: settings.themeName,
            fontFamily: settings.fontFamily,
            radius: settings.radius,
          },
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        const message = Array.isArray(errorData.message) ? errorData.message.join('; ') : errorData.message;
        throw new Error(message || 'Erro ao salvar as configurações da revenda.');
      }
      setSavedSettings(settings);
      setSaveMessage('Configurações salvas para a revenda ativa.');
    } catch (cause) {
      setSettingsError(cause instanceof Error ? cause.message : 'Erro ao salvar configurações.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(savedSettings);
    setPreviewTheme(null);
    setSettingsError(null);
    setSaveMessage(null);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Branding</h1>
        <p className="text-muted-foreground mt-2">
          Personalize a identidade visual da sua loja
        </p>
      </div>
      {isLoadingSettings && <p role="status" className="mb-4 text-sm text-muted-foreground">Carregando identidade visual da revenda ativa...</p>}
      {settingsError && <p role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{settingsError}</p>}
      {saveMessage && <p role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{saveMessage}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Settings Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Configurações de Branding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="merchant-display-name">Nome da loja</Label>
                <Input
                  id="merchant-display-name"
                  value={settings.displayName}
                  onChange={(event) => handleChange('displayName', event)}
                  placeholder="Nome exibido no site da revenda"
                  maxLength={120}
                />
              </div>
              {/* Logo */}
              <div className="space-y-3">
                <Label htmlFor="logo-upload">Logotipo</Label>
                <div className="flex items-center space-x-3">
                  <Input
                    id="logo-upload"
                    placeholder="URL do logotipo"
                    value={settings.logo}
                    onChange={(e) => handleChange('logo', e)}
                  />
                  <Button variant="secondary" size="icon">
                    <ImageIcon className="h-4 w-4" />
                  </Button>
                </div>
                {settings.logo && (
                  <div className="mt-2">
                    <div role="img" aria-label="Prévia do logotipo" className="h-16 w-48 rounded border border-border bg-contain bg-left bg-no-repeat" style={{ backgroundImage: `url("${settings.logo}")` }} />
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Faça upload do seu logotipo (recomendado: PNG com fundo transparente)
                </p>
              </div>

              {/* Favicon */}
              <div className="space-y-3">
                <Label htmlFor="favicon-upload">Favicon</Label>
                <div className="flex items-center space-x-3">
                  <Input
                    id="favicon-upload"
                    placeholder="URL do favicon"
                    value={settings.favicon}
                    onChange={(e) => handleChange('favicon', e)}
                  />
                  <Button variant="secondary" size="icon">
                    <ImageIcon className="h-4 w-4" />
                  </Button>
                </div>
                {settings.favicon && (
                  <div className="mt-2 flex items-center space-x-2">
                    <div role="img" aria-label="Prévia do favicon" className="size-8 rounded border border-border bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url("${settings.favicon}")` }} />
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Faça upload do favicon (recomendado: ICO ou PNG 32x32px)
                </p>
              </div>

              {/* Colors */}
              <div className="space-y-3">
                <Label htmlFor="color-picker">Cores</Label>
                <div className="grid gap-4 md:grid-cols-3">
                  {/* Primary Color */}
                  <div className="space-y-2">
                    <Label htmlFor="primary-color">Cor Primária</Label>
                    <div className="flex items-center space-x-3">
                      <Input
                        id="primary-color"
                        type="color"
                        value={settings.primaryColor}
                        onChange={(e) => handleChange('primaryColor', e)}
                        className="w-10 h-10 p-0"
                      />
                      <span className="font-mono text-xs">{settings.primaryColor}</span>
                    </div>
                    <div className="h-0.5 bg-primary/20">
                      <div
                        className="h-full w-[20%] bg-primary transition-all duration-300"
                        style={{ width: '20%' }}
                      ></div>
                    </div>
                  </div>

                  {/* Secondary Color */}
                  <div className="space-y-2">
                    <Label htmlFor="secondary-color">Cor Secundária</Label>
                    <div className="flex items-center space-x-3">
                      <Input
                        id="secondary-color"
                        type="color"
                        value={settings.secondaryColor}
                        onChange={(e) => handleChange('secondaryColor', e)}
                        className="w-10 h-10 p-0"
                      />
                      <span className="font-mono text-xs">{settings.secondaryColor}</span>
                    </div>
                    <div className="h-0.5 bg-secondary/20">
                      <div
                        className="h-full w-[20%] bg-secondary transition-all duration-300"
                        style={{ width: '20%' }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="accent-color">Cor de destaque</Label>
                    <div className="flex items-center gap-3">
                      <Input
                        id="accent-color"
                        type="color"
                        value={settings.accentColor}
                        onChange={(event) => handleChange('accentColor', event)}
                        className="h-10 w-10 p-0"
                      />
                      <span className="font-mono text-xs">{settings.accentColor}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Typography */}
              <div className="space-y-3">
                <Label htmlFor="font-family">Tipografia</Label>
                <div className="space-y-2">
                  <Select value={settings.fontFamily} onValueChange={(v) => handleChange('fontFamily', v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma fonte" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Inter">Inter</SelectItem>
                      <SelectItem value="Roboto">Roboto</SelectItem>
                      <SelectItem value="Open Sans">Open Sans</SelectItem>
                      <SelectItem value="Lato">Lato</SelectItem>
                      <SelectItem value="Nunito">Nunito</SelectItem>
                      <SelectItem value="Poppins">Poppins</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Radius */}
              <div className="space-y-3">
                <Label htmlFor="radius-slider">Raio das Bordas</Label>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <span className="w-20">{settings.radius}</span>
                    <Slider
                      min={0}
                      max={24}
                      step={1}
                      value={parseInt(settings.radius)}
                      onValueChange={(v) => handleChange('radius', `${v}px`)}
                    />
                  </div>
                </div>
              </div>

              {/* Theme Selection */}
              <div className="space-y-3">
                <Label htmlFor="theme-select">Tema Base</Label>
                <Select
                  value={settings.themeName}
                  onValueChange={(v) => handleChange('themeName', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um tema base" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="autocarro">Autocarro (Padrão)</SelectItem>
                    <SelectItem value="modern">Moderno</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="sport">Esporte</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end space-x-3">
            <Button
              variant="secondary"
              onClick={handleReset}
              disabled={isSaving}
            >
              Redefinir
            </Button>
            <Button
              variant="secondary"
              onClick={handlePreview}
              disabled={isSaving}
            >
              Visualizar
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving || isLoadingSettings}
              className="ml-2"
            >
              {isSaving ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </CardFooter>
        </Card>

        {/* Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Visualização em Tempo Real</CardTitle>
            <CardDescription>
              Veja como suas alterações ficarão em tempo real
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {previewTheme ? (
              <ThemePreviewCustom
                themeSettings={previewTheme}
              />
            ) : (
              <ThemePreviewCustom
                themeSettings={settings}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Custom theme preview component that uses settings instead of theme provider
function ThemePreviewCustom({ themeSettings }: { themeSettings: BrandingSettings }) {
  useEffect(() => {
    const style = document.createElement('style');
    style.id = 'theme-preview-style';

    const css = `
      .merchant-theme-preview {
        --primary: ${themeSettings.primaryColor};
        --secondary: ${themeSettings.secondaryColor};
        --accent: ${themeSettings.accentColor};
        --radius: ${themeSettings.radius};
        --font-family: ${themeSettings.fontFamily};
      }

      .merchant-theme-preview .preview-element {
        font-family: ${themeSettings.fontFamily};
      }
    `;

    style.textContent = css;
    document.head.appendChild(style);

    return () => {
      document.getElementById('theme-preview-style')?.remove();
    };
  }, [themeSettings]);

  return (
    <div className="merchant-theme-preview space-y-4">
      <div className="bg-card rounded-lg p-4 shadow-sm border border-border/50 preview-element">
        <div className="space-y-3">
          {/* Header Preview */}
          <div className="flex items-center justify-between px-4 py-3 bg-primary/10 rounded-lg">
            <div className="flex items-center space-x-2">
              {themeSettings.logo ? (
                <div role="img" aria-label={`Logotipo de ${themeSettings.displayName || 'Minha Revenda'}`} className="h-8 w-20 bg-contain bg-left bg-no-repeat" style={{ backgroundImage: `url("${themeSettings.logo}")` }} />
              ) : (
                <div className="w-8 h-8 bg-primary rounded flex items-center justify-center text-white text-sm">
                  A
                </div>
              )}
              <h2 className="font-semibold text-primary">{themeSettings.displayName || 'Minha Revenda'}</h2>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="secondary">
                Veículos
              </Button>
              <Button variant="secondary">
                Novidades
              </Button>
            </div>
          </div>

          {/* Hero Section Preview */}
          <div className="bg-primary/5 text-primary text-center py-8 rounded-lg">
            <h1 className="text-2xl font-bold mb-3">
              Encontre o veículo perfeito para você
            </h1>
            <p className="mb-4">
              Milhares de carros com qualidade garantida
            </p>
            <Button variant="primary">
              Começar Busca
            </Button>
          </div>

          {/* Card Preview */}
          <div className="bg-card rounded-lg border p-4">
            <h3 className="font-medium mb-2">Honda Civic 2024</h3>
            <p className="text-muted-foreground mb-3">
              Sedan • 15.000 km • R$ 125.000
            </p>
            <div className="flex justify-between items-center">
              <span className="px-2 py-0.5 rounded bg-secondary/20 text-secondary text-xs">
                Disponível
              </span>
              <Button variant="secondary" className="mt-2">
                Ver Detalhes
              </Button>
            </div>
          </div>

          {/* Button Preview */}
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Primário</Button>
            <Button variant="secondary">Secundário</Button>
            <Button variant="ghost">Outline</Button>
            <Button variant="danger">Destrutivo</Button>
          </div>

          {/* Input Preview */}
          <div class="mt-4">
            <Label htmlFor="preview-input">Input de exemplo</Label>
            <Input
              id="preview-input"
              placeholder="Digite algo aqui..."
              className="preview-element"
            />
          </div>
        </div>
      </div>
    </div>
  );
}