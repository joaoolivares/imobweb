'use client';

import { useTheme } from '@/lib/theme-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import type { ThemeName } from '@/lib/themes';

const themeNames: ThemeName[] = ['autocarro', 'onyx'];

export default function ThemePreview() {
  const { theme, setTheme, tokens } = useTheme();

  return (
    <div className="min-h-screen bg-background p-6">
      <h1 className="text-2xl font-bold mb-6">Theme Preview</h1>

      <div className="space-y-6">
        {/* Theme Selector */}
        <div className="border rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium">Current Theme:</h2>
            <Badge>{theme}</Badge>
          </div>

          <div className="space-y-4">
            {themeNames.map((t) => (
              <div key={t} className="flex items-center">
                <Switch
                  checked={theme === t}
                  onCheckedChange={(checked: boolean) => { if (checked) setTheme(t); }}
                  aria-label={`Switch to ${t} theme`}
                />
                <span className="ml-3">{t === 'autocarro' ? 'RevendaWebCar (Padrão)' : t === 'onyx' ? 'Midnight Onyx (Tema 2)' : t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Token Display */}
        <div className="border rounded-lg p-4">
          <h2 className="text-lg font-medium mb-4">Design Tokens</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold mb-2">Colors</h3>
              <div className="space-y-2">
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded bg-primary text-white flex items-center justify-center text-xs">P</div>
                  <span className="ml-2">--primary: {tokens.primary}</span>
                </div>
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded bg-secondary text-white flex items-center justify-center text-xs">S</div>
                  <span className="ml-2">--secondary: {tokens.secondary}</span>
                </div>
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded bg-muted text-white flex items-center justify-center text-xs">M</div>
                  <span className="ml-2">--muted: {tokens.muted}</span>
                </div>
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded bg-accent text-white flex items-center justify-center text-xs">A</div>
                  <span className="ml-2">--accent: {tokens.accent}</span>
                </div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Other Tokens</h3>
              <div className="space-y-2">
                <div>--background: {tokens.background}</div>
                <div>--foreground: {tokens.foreground}</div>
                <div>--border: {tokens.border}</div>
                <div>--radius: {tokens.radius}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Component Preview */}
        <div className="border rounded-lg p-4">
          <h2 className="text-lg font-medium mb-4">Component Preview</h2>
          <div className="space-y-4">
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Card Title</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  This is a preview of how components look with the current theme.
                </p>
                <Button variant="primary" className="mt-2">
                  Default Button
                </Button>
                <Button variant="danger" className="mt-2">
                  Destructive
                </Button>
                <Button variant="ghost" className="mt-2">
                  Outline
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}