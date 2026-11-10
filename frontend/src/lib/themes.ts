export type ThemeName = 'autocarro' | 'modern' | 'premium' | 'sport' | 'onyx';

export interface ThemeTokens {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  border: string;
  input: string;
  ring: string;
  radius: string;
}

// RevendaWebCar base theme; the persisted `autocarro` key remains a compatibility identifier.
export const autocarro: ThemeTokens = {
  background: '#f5f7fa',
  foreground: '#152238',
  card: '#ffffff',
  cardForeground: '#152238',
  primary: '#1264a3',
  primaryForeground: '#ffffff',
  secondary: '#e8f0f7',
  secondaryForeground: '#164568',
  muted: '#eef2f5',
  mutedForeground: '#617083',
  accent: '#e7f4f1',
  accentForeground: '#12605b',
  destructive: '#bd3f45',
  destructiveForeground: '#ffffff',
  border: '#dbe3ea',
  input: '#dbe3ea',
  ring: '#1264a3',
  radius: '0.5rem',
};

// Modern theme
export const modern: ThemeTokens = {
  background: '#ffffff',
  foreground: '#000000',
  card: '#f8f9fa',
  cardForeground: '#000000',
  primary: '#0d6efd',
  primaryForeground: '#ffffff',
  secondary: '#e9ecef',
  secondaryForeground: '#000000',
  muted: '#f8f9fa',
  mutedForeground: '#6c757d',
  accent: '#fff3cd',
  accentForeground: '#000000',
  destructive: '#dc3545',
  destructiveForeground: '#ffffff',
  border: '#dee2e6',
  input: '#dee2e6',
  ring: '#0d6efd',
  radius: '0.5rem',
};

// Premium theme
export const premium: ThemeTokens = {
  background: '#fafafa',
  foreground: '#212529',
  card: '#ffffff',
  cardForeground: '#212529',
  primary: '#6f42c1',
  primaryForeground: '#ffffff',
  secondary: '#e2e3e5',
  secondaryForeground: '#212529',
  muted: '#f8f9fa',
  mutedForeground: '#6c757d',
  accent: '#e2e3e5',
  accentForeground: '#212529',
  destructive: '#fd7e14',
  destructiveForeground: '#ffffff',
  border: '#ced4da',
  input: '#ced4da',
  ring: '#6f42c1',
  radius: '0.5rem',
};

// Sport theme
export const sport: ThemeTokens = {
  background: '#f8f9fa',
  foreground: '#212529',
  card: '#ffffff',
  cardForeground: '#212529',
  primary: '#dc3545',
  primaryForeground: '#ffffff',
  secondary: '#e9ecef',
  secondaryForeground: '#212529',
  muted: '#f8f9fa',
  mutedForeground: '#6c757d',
  accent: '#ffe5e5',
  accentForeground: '#212529',
  destructive: '#dc3545',
  destructiveForeground: '#ffffff',
  border: '#dee2e6',
  input: '#dee2e6',
  ring: '#dc3545',
  radius: '0.5rem',
};

// Midnight Onyx storefront theme
export const onyx: ThemeTokens = {
  background: '#090c10',
  foreground: '#f2f4f8',
  card: '#11141b',
  cardForeground: '#f2f4f8',
  primary: '#d97707',
  primaryForeground: '#fff1e6',
  secondary: '#1d1f27',
  secondaryForeground: '#e5e7ee',
  muted: '#191b23',
  mutedForeground: '#b8c0cc',
  accent: '#272a32',
  accentForeground: '#ffb77d',
  destructive: '#ffb4ab',
  destructiveForeground: '#690005',
  border: '#32353d',
  input: '#32353d',
  ring: '#ffb77d',
  radius: '0.75rem',
};

export const themes: Record<ThemeName, ThemeTokens> = {
  autocarro,
  modern,
  premium,
  sport,
  onyx,
};