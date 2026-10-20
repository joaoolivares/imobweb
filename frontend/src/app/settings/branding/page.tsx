'use client';

import { useState, useEffect, type CSSProperties } from 'react';
import { useTheme } from '@/lib/theme-provider';
import { themes, type ThemeName } from '@/lib/themes';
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
import { ArrowRight, ChevronRight, Image as ImageIcon, MessageCircle, Search, Store } from 'lucide-react';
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
  themeName: ThemeName;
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
  const isDirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadSettings = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings`);
        if (!response.ok) throw new Error('Não foi possível carregar as configurações da revenda.');
        const result = await response.json();
        const layoutTheme = result.theme && typeof result.theme === 'object' ? result.theme : {};
        const themeName = typeof layoutTheme.themeName === 'string' && layoutTheme.themeName in themes
          ? layoutTheme.themeName as ThemeName
          : theme;
        const preset = themes[themeName];
        const loaded: BrandingSettings = {
          displayName: result.displayName ?? '',
          logo: result.logoUrl ?? '',
          favicon: result.faviconUrl ?? '',
          primaryColor: result.primaryColor ?? preset.primary,
          secondaryColor: result.secondaryColor ?? preset.secondary,
          accentColor: result.accentColor ?? preset.accent,
          fontFamily: typeof layoutTheme.fontFamily === 'string' ? layoutTheme.fontFamily : 'Plus Jakarta Sans',
          radius: typeof layoutTheme.radius === 'string' ? layoutTheme.radius : preset.radius,
          themeName,
        };
        if (!cancelled) {
          setSettings(loaded);
          setSavedSettings(loaded);
          setPreviewTheme(loaded);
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

  const handleThemeNameChange = (value: string) => {
    if (!(value in themes)) return;
    const preset = themes[value as ThemeName];
    setSettings(current => ({
      ...current,
      themeName: value as ThemeName,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
      accentColor: preset.accent,
      radius: preset.radius,
    }));
  };

  const radiusPixels = Math.round(
    Number.parseFloat(settings.radius) * (settings.radius.trim().endsWith('rem') ? 16 : 1),
  );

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
    setPreviewTheme(savedSettings);
    setSettingsError(null);
    setSaveMessage(null);
  };

  return (
    <div className="space-y-6 py-2">
      <div className="space-y-6">
        <header className="flex flex-col gap-3 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold uppercase tracking-wider text-primary">Configurações gerais</span>
              <span aria-hidden="true">·</span>
              <span>Identidade visual da revenda</span>
            </div>
            <h2 className="mt-2 text-xl font-semibold tracking-tight">Branding</h2>
            <p className="mt-1 text-sm text-muted-foreground">Personalize logotipo, paleta cromática e componentes da vitrine pública.</p>
          </div>
          <span className={`self-start rounded-full px-2.5 py-1 text-[11px] font-semibold sm:self-auto ${isDirty ? 'bg-amber-100 text-amber-800' : 'bg-muted text-muted-foreground'}`}>
            {isLoadingSettings ? 'Carregando' : isDirty ? 'Alterações pendentes' : 'Sincronizado'}
          </span>
        </header>
      {isLoadingSettings && <p role="status" className="mb-4 text-sm text-muted-foreground">Carregando identidade visual da revenda ativa...</p>}
      {settingsError && <p role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{settingsError}</p>}
      {saveMessage && <p role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{saveMessage}</p>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Settings Form */}
        <Card className="h-fit border-border/70 bg-card shadow-sm lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-4">
              <CardTitle className="flex items-center gap-2"><ImageIcon className="size-5 text-primary" /> Configurações de Branding</CardTitle>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Tema da revenda</span>
            </div>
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
                <Label htmlFor="font-family">Fonte dos títulos</Label>
                <div className="space-y-2">
                  <Select value={settings.fontFamily} onValueChange={(v) => handleChange('fontFamily', v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma fonte" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Space Grotesk">Space Grotesk</SelectItem>
                      <SelectItem value="Plus Jakarta Sans">Plus Jakarta Sans</SelectItem>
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
                      value={radiusPixels}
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
                  onValueChange={handleThemeNameChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um tema base" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="autocarro">RevendaWebCar (Padrão)</SelectItem>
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
              disabled={isSaving || isLoadingSettings}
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
        <Card className="h-fit border-border/70 bg-card shadow-sm lg:sticky lg:top-24 lg:col-span-5">
          <CardHeader>
            <CardTitle>Visualização em Tempo Real</CardTitle>
            <CardDescription>
              Clique em Visualizar para aplicar as alterações nesta prévia do showroom.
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
    </div>
  );
}

function ThemePreviewCustom({ themeSettings }: { themeSettings: BrandingSettings }) {
  const previewStyle = {
    '--preview-primary': themeSettings.primaryColor,
    '--preview-secondary': themeSettings.secondaryColor,
    '--preview-accent': themeSettings.accentColor,
    '--preview-radius': themeSettings.radius,
    '--preview-font': themeSettings.fontFamily,
    borderRadius: 'var(--preview-radius)',
  } as CSSProperties;
  const heroImage = 'https://lh3.googleusercontent.com/aida-public/AB6AXuBURdLlqVVknMNL5HP8kqgj7k3Dcp3H2zUr7_eWzmF0u3WlU7mMjW2POPrBmLeLkeLtD4QBvsXxiUVwhepPhTbxtABne-zH2W5kg8v1LYNcOshGPErGk9HtHFtQtYZxy7uagMPtONSj-rXydImkzQP7ez1-ZUBhZwTzo7x9swdMvf9M3tspoXb8np2j-N_H3YLUWP2nNi0DNXwvaSYLmtMr0Qt3HfWK17XBwQjInk1Kcv7WmiaqihX5mQ';
  const cornerStyle = { borderRadius: 'var(--preview-radius)' };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white text-[#191c1e] shadow-sm" style={previewStyle}>
      <header className="flex min-h-12 items-center justify-between gap-2 border-b border-[#e4e7eb] bg-white px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {themeSettings.logo ? (
            <span role="img" aria-label={`Logotipo de ${themeSettings.displayName || 'Minha Revenda'}`} className="size-7 shrink-0 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url("${themeSettings.logo}")` }} />
          ) : (
            <span className="grid size-7 shrink-0 place-items-center text-white" style={{ ...cornerStyle, backgroundColor: 'var(--preview-primary)' }}><Store className="size-4" /></span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-[9px] font-bold text-[#343a46]" style={{ fontFamily: 'var(--preview-font)' }}>RevendaWebCar</span>
            <span className="block truncate text-[8px] text-[#7c8492]">{themeSettings.displayName || 'Sua revenda'}</span>
          </span>
        </div>
        <nav className="hidden items-center gap-3 text-[8px] font-semibold sm:flex" style={{ color: 'var(--preview-secondary)' }} aria-label="Prévia da navegação da vitrine">
          <span>Meu estoque</span><span>Financiamento</span><span>A loja</span>
        </nav>
        <span className="inline-flex shrink-0 items-center gap-1.5 border border-[#e0e3e5] bg-white px-2 py-1.5 text-[8px] font-bold" style={cornerStyle}>
          <MessageCircle className="size-3" style={{ color: 'var(--preview-primary)' }} /> Fale com a loja
        </span>
      </header>

      <section className="relative flex min-h-48 items-center overflow-hidden px-4 py-5 text-white sm:min-h-56 sm:px-6" style={{ ...cornerStyle, backgroundImage: `linear-gradient(90deg, rgba(17,22,28,.82), rgba(17,22,28,.48) 62%, rgba(17,22,28,.18)), url("${heroImage}")`, backgroundPosition: 'center 58%', backgroundSize: 'cover' }}>
        <div className="relative z-10 max-w-[75%]">
          <span className="inline-flex items-center gap-1.5 text-[8px] font-extrabold uppercase tracking-wider"><Store className="size-3" />{themeSettings.displayName || 'Sua revenda'}</span>
          <h3 className="mt-2 text-xl font-bold leading-tight sm:text-2xl" style={{ fontFamily: 'var(--preview-font)' }}>Encontre seu próximo carro.</h3>
          <p className="mt-2 max-w-xs text-[9px] leading-relaxed text-white/80 sm:text-[10px]">Explore os veículos disponíveis e fale diretamente com a equipe.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="inline-flex min-h-8 items-center gap-1.5 px-3 text-[8px] font-bold text-white" style={{ ...cornerStyle, backgroundColor: 'var(--preview-primary)' }}>Ver estoque <ArrowRight className="size-3" /></span>
            <span className="inline-flex min-h-8 items-center gap-1.5 border border-white/60 px-3 text-[8px] font-bold text-white" style={cornerStyle}><MessageCircle className="size-3" /> WhatsApp</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-1.5 border-b border-[#e4e7eb] bg-white p-2 sm:grid-cols-4">
        {['Marca', 'Modelo', 'Ano', 'Combustível'].map(filter => (
          <span key={filter} className="flex min-h-8 items-center justify-between gap-1 border border-[#e0e3e5] bg-[#f7f9fb] px-2 text-[8px] text-[#667085]" style={cornerStyle}>{filter}<ChevronRight className="size-3 rotate-90" /></span>
        ))}
        <span className="col-span-3 flex min-h-8 items-center justify-center gap-1.5 text-[8px] font-bold text-white sm:col-span-1" style={{ ...cornerStyle, backgroundColor: 'var(--preview-primary)' }}><Search className="size-3" /> Buscar estoque</span>
      </div>

      <section className="bg-[#f7f9fb] px-3 py-4 sm:px-4">
        <div className="mb-3 flex items-end justify-between gap-2">
          <div>
            <span className="text-[7px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--preview-primary)' }}>Os mais vistos</span>
            <h4 className="mt-1 text-sm font-bold text-[#191c1e]" style={{ fontFamily: 'var(--preview-font)' }}>Destaques do estoque</h4>
          </div>
          <span className="inline-flex items-center gap-1 text-[8px] font-bold" style={{ color: 'var(--preview-primary)' }}>Ver estoque <ArrowRight className="size-3" /></span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {['Honda Civic', 'Toyota Corolla'].map((vehicle, index) => (
            <article key={vehicle} className="overflow-hidden border border-[#e0e3e5] bg-white" style={cornerStyle}>
              <div className="relative h-20 bg-cover bg-center sm:h-24" style={{ backgroundImage: `url("${heroImage}")` }}>
                <span className="absolute left-1.5 top-1.5 px-1.5 py-1 text-[7px] font-bold" style={{ ...cornerStyle, backgroundColor: 'var(--preview-accent)', color: 'var(--preview-primary)' }}>Disponível</span>
                <span className="absolute right-1.5 top-1.5 bg-white/95 px-1.5 py-1 text-[7px] font-bold text-[#343a46]" style={cornerStyle}>2024</span>
              </div>
              <div className="p-2">
                <span className="text-[7px] font-bold uppercase tracking-wider text-[#667085]">{index === 0 ? 'Honda' : 'Toyota'}</span>
                <h5 className="truncate text-[10px] font-bold text-[#191c1e]" style={{ fontFamily: 'var(--preview-font)' }}>{vehicle}</h5>
                <div className="mt-2 flex items-center justify-between border-t border-[#e8ebef] pt-1.5">
                  <span className="text-[7px] text-[#667085]">15.000 km</span>
                  <strong className="text-[9px]" style={{ color: 'var(--preview-primary)' }}>R$ 125.000</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}