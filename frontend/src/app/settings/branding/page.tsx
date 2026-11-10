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
import { ArrowRight, ChevronRight, Image as ImageIcon, MessageCircle, Search, Store, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface BrandingSettings {
  displayName: string;
  logo: string;
  favicon: string;
  heroImage: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  radius: string;
  themeName: ThemeName;
}

function readableTextColor(color: string) {
  const channels = [1, 3, 5].map(index => Number.parseInt(color.slice(index, index + 2), 16) / 255);
  const luminance = channels
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0);
  return luminance > 0.179 ? '#17100a' : '#fff1e6';
}

function BrandingUpload({ id, label, hint, accept, value, uploading, disabled, onFile, onRemove, previewClassName }: {
  id: string;
  label: string;
  hint: string;
  accept: string;
  value: string;
  uploading: boolean;
  disabled: boolean;
  onFile: (file: File) => void;
  onRemove: () => void;
  previewClassName: string;
}) {
  const [dragging, setDragging] = useState(false);
  return (
    <div className="space-y-3">
      <Label htmlFor={id}>{label}</Label>
      <label
        htmlFor={id}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file && !disabled) onFile(file);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center transition-colors ${dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/60'}`}
      >
        {value ? (
          <div className="relative">
            <button
              type="button"
              aria-label={`Remover ${label.toLowerCase()}`}
              disabled={disabled}
              onClick={(event) => { event.preventDefault(); event.stopPropagation(); onRemove(); }}
              className="absolute -right-3 -top-3 z-10 grid size-6 place-items-center rounded-full bg-destructive text-destructive-foreground shadow hover:opacity-90"
            >
              <X className="size-3.5" />
            </button>
            <div role="img" aria-label={`Prévia de ${label.toLowerCase()}`} className={`rounded border border-border bg-contain bg-no-repeat ${previewClassName}`} style={{ backgroundImage: `url("${value}")` }} />
          </div>
        ) : (
          <>
            <ImageIcon className="size-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{uploading ? 'Enviando...' : hint}</span>
          </>
        )}
        {value && uploading && <span className="text-xs text-muted-foreground">Enviando...</span>}
        <input
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onFile(file);
          }}
        />
      </label>
    </div>
  );
}

export default function SettingsBrandingPage() {
  const { theme, tokens } = useTheme();
  const { fetch: authFetch, user } = useAuth();
  const [settings, setSettings] = useState<BrandingSettings>({
    displayName: '',
    logo: '',
    favicon: '',
    heroImage: '',
    primaryColor: tokens.primary,
    secondaryColor: tokens.secondary,
    accentColor: tokens.accent,
    fontFamily: 'Inter',
    radius: tokens.radius,
    themeName: theme
  });

  const [savedSettings, setSavedSettings] = useState<BrandingSettings>(settings);
  const [previewTheme, setPreviewTheme] = useState<BrandingSettings | null>(null);
  const [uploading, setUploading] = useState<'logo' | 'favicon' | 'heroImage' | null>(null);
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
          heroImage: result.heroImageUrl ?? '',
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

  const handleUpload = async (kind: 'logo' | 'favicon' | 'heroImage', file: File) => {
    setUploading(kind);
    setSettingsError(null);
    setSaveMessage(null);
    try {
      const body = new FormData();
      body.append('file', file);
      const endpoint = kind === 'heroImage' ? 'hero-image' : kind;
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings/${endpoint}`, {
        method: 'POST',
        body,
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const message = Array.isArray(errorData.message) ? errorData.message.join('; ') : errorData.message;
        throw new Error(message || 'Não foi possível enviar a imagem.');
      }
      const result = await response.json();
      const url: string = (kind === 'logo' ? result.logoUrl : kind === 'favicon' ? result.faviconUrl : result.heroImageUrl) ?? '';
      setSettings(current => ({ ...current, [kind]: url }));
      setSavedSettings(current => ({ ...current, [kind]: url }));
      setPreviewTheme(current => (current ? { ...current, [kind]: url } : current));
      setSaveMessage(kind === 'logo' ? 'Logotipo enviado e salvo.' : kind === 'favicon' ? 'Favicon enviado e salvo.' : 'Imagem de destaque enviada e salva.');
    } catch (cause) {
      setSettingsError(cause instanceof Error ? cause.message : 'Erro ao enviar a imagem.');
    } finally {
      setUploading(null);
    }
  };

  const handleRemove = async (kind: 'logo' | 'favicon' | 'heroImage') => {
    setUploading(kind);
    setSettingsError(null);
    setSaveMessage(null);
    try {
      const endpoint = kind === 'heroImage' ? 'hero-image' : kind;
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings/${endpoint}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Não foi possível remover a imagem.');
      setSettings(current => ({ ...current, [kind]: '' }));
      setSavedSettings(current => ({ ...current, [kind]: '' }));
      setPreviewTheme(current => (current ? { ...current, [kind]: '' } : current));
      setSaveMessage(kind === 'logo' ? 'Logotipo removido.' : kind === 'favicon' ? 'Favicon removido.' : 'Imagem de destaque removida.');
    } catch (cause) {
      setSettingsError(cause instanceof Error ? cause.message : 'Erro ao remover a imagem.');
    } finally {
      setUploading(null);
    }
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
              <BrandingUpload
                id="logo-upload"
                label="Logotipo"
                hint="Arraste o logotipo ou clique para selecionar (PNG, SVG ou outro formato de imagem, até 2 MB)"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg,image/x-icon,image/vnd.microsoft.icon,.ico"
                value={settings.logo}
                uploading={uploading === 'logo'}
                disabled={uploading !== null || isSaving || isLoadingSettings}
                onFile={(file) => handleUpload('logo', file)}
                onRemove={() => handleRemove('logo')}
                previewClassName="h-16 w-48 bg-left"
              />

              <BrandingUpload
                id="hero-image-upload"
                label="Imagem de destaque"
                hint="Arraste a imagem ou clique para selecionar (até 2 MB). O envio é salvo imediatamente. Sem imagem, a vitrine usa a foto do veículo."
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,.ico"
                value={settings.heroImage}
                uploading={uploading === 'heroImage'}
                disabled={uploading !== null || isSaving || isLoadingSettings}
                onFile={(file) => handleUpload('heroImage', file)}
                onRemove={() => handleRemove('heroImage')}
                previewClassName="h-28 w-64 bg-center"
              />

              <BrandingUpload
                id="favicon-upload"
                label="Favicon"
                hint="Arraste o favicon ou clique para selecionar (ICO ou PNG 32x32px, at� 2 MB)"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,.ico"
                value={settings.favicon}
                uploading={uploading === 'favicon'}
                disabled={uploading !== null || isSaving || isLoadingSettings}
                onFile={(file) => handleUpload('favicon', file)}
                onRemove={() => handleRemove('favicon')}
                previewClassName="size-8 bg-center"
              />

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
                    <SelectItem value="onyx">Midnight Onyx (Tema 2)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end space-x-3">
            <Button
              variant="secondary"
              onClick={handleReset}
              disabled={isSaving || uploading !== null}
            >
              Redefinir
            </Button>
            <Button
              variant="secondary"
              onClick={handlePreview}
              disabled={isSaving || isLoadingSettings || uploading !== null}
            >
              Visualizar
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving || isLoadingSettings || uploading !== null}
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
              Clique em Visualizar para aplicar as alterações. No tema Onyx, alterne entre a home e o detalhe do veículo na própria prévia.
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
  const [previewPage, setPreviewPage] = useState<'home' | 'vehicle'>('home');
  const previewStyle = {
    '--preview-primary': themeSettings.primaryColor,
    '--preview-primary-foreground': readableTextColor(themeSettings.primaryColor),
    '--preview-secondary': themeSettings.secondaryColor,
    '--preview-secondary-foreground': readableTextColor(themeSettings.secondaryColor),
    '--preview-accent': themeSettings.accentColor,
    '--preview-radius': themeSettings.radius,
    '--preview-font': themeSettings.fontFamily,
    borderRadius: 'var(--preview-radius)',
  } as CSSProperties;
  const sampleVehicleImage = 'https://lh3.googleusercontent.com/aida-public/AB6AXuBURdLlqVVknMNL5HP8kqgj7k3Dcp3H2zUr7_eWzmF0u3WlU7mMjW2POPrBmLeLkeLtD4QBvsXxiUVwhepPhTbxtABne-zH2W5kg8v1LYNcOshGPErGk9HtHFtQtYZxy7uagMPtONSj-rXydImkzQP7ez1-ZUBhZwTzo7x9swdMvf9M3tspoXb8np2j-N_H3YLUWP2nNi0DNXwvaSYLmtMr0Qt3HfWK17XBwQjInk1Kcv7WmiaqihX5mQ';
  const heroImage = themeSettings.heroImage || sampleVehicleImage;
  const cornerStyle = { borderRadius: 'var(--preview-radius)' };

  if (themeSettings.themeName === 'onyx') {
    return (
      <div className="overflow-hidden border border-[#34343a] bg-[#090c10] text-[#e1e2ec] shadow-lg" style={previewStyle}>
        <header className="flex min-h-12 items-center justify-between gap-2 border-b border-white/10 bg-[#11141b] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            {themeSettings.logo ? (
              <span role="img" aria-label={`Logotipo de ${themeSettings.displayName || 'Minha Revenda'}`} className="h-7 w-24 shrink-0 bg-contain bg-left bg-no-repeat" style={{ backgroundImage: `url("${themeSettings.logo}")` }} />
            ) : (
              <span className="grid size-7 shrink-0 place-items-center" style={{ ...cornerStyle, backgroundColor: 'var(--preview-primary)', color: 'var(--preview-primary-foreground)' }}><Store className="size-4" /></span>
            )}
            {!themeSettings.logo && <span className="min-w-0"><span className="block truncate text-[9px] font-bold text-white" style={{ fontFamily: 'var(--preview-font)' }}>{themeSettings.displayName || 'Sua revenda'}</span></span>}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 border px-2 py-1.5 text-[8px] font-bold text-white" style={{ ...cornerStyle, borderColor: 'color-mix(in srgb, var(--preview-primary) 40%, transparent)', color: '#fff' }}><MessageCircle className="size-3" /> Fale com a loja</span>
        </header>

        <div className="flex gap-1 border-b border-white/10 bg-[#0d1016] px-3 pt-2">
          <button type="button" aria-pressed={previewPage === 'home'} onClick={() => setPreviewPage('home')} className={`border-b-2 px-2 pb-2 text-[8px] font-bold ${previewPage === 'home' ? '' : 'border-transparent text-[#9ba5b8]'}`} style={previewPage === 'home' ? { borderColor: 'var(--preview-accent)', color: 'var(--preview-accent)' } : undefined}>Home</button>
          <button type="button" aria-pressed={previewPage === 'vehicle'} onClick={() => setPreviewPage('vehicle')} className={`border-b-2 px-2 pb-2 text-[8px] font-bold ${previewPage === 'vehicle' ? '' : 'border-transparent text-[#9ba5b8]'}`} style={previewPage === 'vehicle' ? { borderColor: 'var(--preview-accent)', color: 'var(--preview-accent)' } : undefined}>Detalhe do veículo</button>
          <span className="ml-auto self-center pb-2 text-[7px] font-bold uppercase tracking-wider text-[#9ba5b8]">Midnight Onyx</span>
        </div>

        {previewPage === 'home' ? (
          <>
            <section className="grid gap-3 p-3 sm:grid-cols-[.8fr_1.2fr] sm:items-center sm:p-4">
              <div className="py-1">
                <span className="inline-flex items-center gap-1 text-[7px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--preview-accent)' }}><Store className="size-3" /> {themeSettings.displayName || 'Sua revenda'}</span>
                <h3 className="mt-2 text-lg font-extrabold leading-tight text-white sm:text-xl" style={{ fontFamily: 'var(--preview-font)' }}>Encontre seu próximo carro.</h3>
                <p className="mt-2 text-[8px] leading-relaxed text-[#aeb7c5]">Explore os veículos disponíveis e fale diretamente com a equipe.</p>
                <span className="mt-3 inline-flex min-h-7 items-center gap-1 px-2.5 text-[7px] font-extrabold text-white" style={{ ...cornerStyle, backgroundColor: 'var(--preview-primary)', color: '#fff' }}>Ver estoque <ArrowRight className="size-3" /></span>
              </div>
              <div className="relative min-h-36 overflow-hidden border bg-cover bg-center sm:min-h-44" style={{ ...cornerStyle, borderColor: 'color-mix(in srgb, var(--preview-accent) 30%, transparent)', backgroundImage: `linear-gradient(0deg, rgba(5,7,10,.88), transparent 70%), url("${heroImage}")` }}>
                <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[7px] font-bold" style={{ color: 'var(--preview-accent)' }}>DESTAQUE DO ESTOQUE</span>
                <div className="absolute inset-x-2 bottom-2">
                  <span className="block text-[8px] font-bold text-white">{themeSettings.heroImage ? 'Descubra nosso acervo' : 'Porsche 911 GT3 RS'}</span>
                  <strong className="text-[11px]" style={{ color: 'var(--preview-accent)' }}>{themeSettings.heroImage ? themeSettings.displayName || 'Sua revenda' : 'R$ 2.450.000'}</strong>
                </div>
              </div>
            </section>
            <section className="border-t border-white/10 bg-[#0c0f15] p-3">
              <div className="mb-2 flex items-center justify-between"><div><span className="text-[7px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--preview-accent)' }}>Os mais vistos</span><h4 className="mt-1 text-[11px] font-bold text-white" style={{ fontFamily: 'var(--preview-font)' }}>Destaques do estoque</h4></div><Search className="size-3.5" style={{ color: 'var(--preview-accent)' }} /></div>
              <div className="grid grid-cols-2 gap-2">
                {['Porsche 911 GT3 RS', 'BMW M4 Competition'].map((vehicle, index) => (
                  <article key={vehicle} className="overflow-hidden border border-white/10 bg-[#11141b]" style={cornerStyle}>
                    <div className="h-16 bg-cover bg-center" style={{ backgroundImage: `url("${sampleVehicleImage}")` }} />
                    <div className="p-2"><span className="text-[7px] text-[#9ba5b8]">{index === 0 ? '2024 · 2.400 km' : '2023 · 8.900 km'}</span><h5 className="truncate text-[8px] font-bold text-white">{vehicle}</h5><strong className="text-[8px]" style={{ color: 'var(--preview-accent)' }}>{index === 0 ? 'R$ 2.450.000' : 'R$ 789.000'}</strong></div>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="p-3 sm:p-4">
            <div className="mb-2 flex items-end justify-between gap-2 border-b border-white/10 pb-2">
              <div><span className="text-[7px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--preview-accent)' }}>Porsche · 2024/2024</span><h3 className="mt-1 text-base font-extrabold text-white sm:text-lg" style={{ fontFamily: 'var(--preview-font)' }}>911 GT3 RS <span style={{ color: 'var(--preview-accent)' }}>Weissach</span></h3></div>
              <span className="text-right text-[7px] text-[#9ba5b8]">QUILOMETRAGEM<strong className="block text-[9px] text-white">2.400 km</strong></span>
            </div>
            <div className="relative min-h-36 border bg-cover bg-center sm:min-h-48" style={{ ...cornerStyle, borderColor: 'color-mix(in srgb, var(--preview-accent) 30%, transparent)', backgroundImage: `linear-gradient(0deg, rgba(5,7,10,.55), transparent 60%), url("${sampleVehicleImage}")` }}>
              <span className="absolute bottom-2 right-2 rounded bg-black/65 px-2 py-1 text-[7px] text-white">1 de 8 fotos</span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-[1.2fr_.8fr]">
              <article className="border border-white/10 bg-[#11141b] p-2.5" style={cornerStyle}>
                <span className="text-[7px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--preview-accent)' }}>Informações do veículo</span>
                <h4 className="mt-1 text-[10px] font-bold text-white">Especificações</h4>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {['525 cv · Potência', '296 km/h · Máxima', 'Automático · Câmbio', 'Arctic Grey · Cor'].map(spec => <span key={spec} className="border border-white/10 bg-white/[.025] px-1.5 py-1 text-[7px] text-[#b8c0cc]">{spec}</span>)}
                </div>
              </article>
              <article className="border border-white/10 bg-[#11141b] p-2.5" style={cornerStyle}>
                <span className="text-[7px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--preview-accent)' }}>Preço do veículo</span>
                <strong className="mt-1 block text-base" style={{ color: 'var(--preview-accent)' }}>R$ 2.450.000</strong>
                <span className="mt-2 flex min-h-7 items-center justify-center gap-1 px-2 text-[7px] font-bold text-white" style={{ ...cornerStyle, backgroundColor: 'var(--preview-primary)', color: '#fff' }}><MessageCircle className="size-3" /> Fale com a loja</span>
                <span className="mt-2 block text-[7px] text-[#9ba5b8]">Consulte condições de pagamento</span>
              </article>
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white text-[#191c1e] shadow-sm" style={previewStyle}>
      <header className="flex min-h-12 items-center justify-between gap-2 border-b border-[#e4e7eb] bg-white px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {themeSettings.logo ? (
            <span role="img" aria-label={`Logotipo de ${themeSettings.displayName || 'Minha Revenda'}`} className="h-7 w-24 shrink-0 bg-contain bg-left bg-no-repeat" style={{ backgroundImage: `url("${themeSettings.logo}")` }} />
          ) : (
            <span className="grid size-7 shrink-0 place-items-center text-white" style={{ ...cornerStyle, backgroundColor: 'var(--preview-primary)' }}><Store className="size-4" /></span>
          )}
          {!themeSettings.logo && <span className="min-w-0"><span className="block truncate text-[9px] font-bold text-[#343a46]" style={{ fontFamily: 'var(--preview-font)' }}>{themeSettings.displayName || 'Sua revenda'}</span></span>}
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
              <div className="relative h-20 bg-cover bg-center sm:h-24" style={{ backgroundImage: `url("${sampleVehicleImage}")` }}>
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
