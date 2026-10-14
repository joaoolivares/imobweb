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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Globe, Check, Shield, Server } from 'lucide-react';

interface DomainSettings {
  primaryDomain: string;
  secondaryDomains: string[];
  sslEnabled: boolean;
  wwwRedirect: boolean;
  cdnEnabled: boolean;
  customSSL: boolean;
  sslCertificate: string;
  sslPrivateKey: string;
}

export default function SettingsDomainPage() {
  const [settings, setSettings] = useState<DomainSettings>({
    primaryDomain: 'loja.autocarro.com.br',
    secondaryDomains: ['www.minhaloja.com.br'],
    sslEnabled: true,
    wwwRedirect: true,
    cdnEnabled: true,
    customSSL: false,
    sslCertificate: '',
    sslPrivateKey: ''
  });

  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{
    domain: string;
    status: 'checking' | 'active' | 'pending' | 'error';
    message?: string;
  } | null>(null);

  const handleChange = (
    field: keyof DomainSettings,
    value: string | boolean | string[] | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setSettings(prev => {
      if (field === 'secondaryDomains') {
        if (typeof value === 'string') {
          // Handle comma-separated list input
          const domains = value
            .split(',')
            .map(d => d.trim())
            .filter(d => d.length > 0);
          return { ...prev, secondaryDomains: domains };
        }
        return { ...prev, secondaryDomains: value as string[] };
      }
      const newValue = typeof value === 'string' ? value : (value.target as HTMLInputElement | HTMLTextAreaElement).checked ?? (value.target as HTMLInputElement).value;
      return { ...prev, [field]: newValue as DomainSettings[keyof DomainSettings] };
    });
  };

  const handleAddDomain = () => {
    const newDomain = prompt('Digite o domínio para adicionar (ex: blog.minhaloja.com.br)');
    if (newDomain && newDomain.trim()) {
      setSettings(prev => ({
        ...prev,
        secondaryDomains: [...prev.secondaryDomains, newDomain.trim()]
      }));
    }
  };

  const handleRemoveDomain = (index: number) => {
    setSettings(prev => ({
      ...prev,
      secondaryDomains: prev.secondaryDomains.filter((_, i) => i !== index)
    }));
  };

  const handleCheckDomain = async (domain: string) => {
    setStatus({
      domain,
      status: 'checking'
    });

    // Simulate domain check
    setTimeout(() => {
      // In a real app, this would make an API call to check DNS/SSL status
      const isActive = Math.random() > 0.3; // 70% chance of success for demo
      setStatus({
        domain,
        status: isActive ? 'active' : 'error',
        message: isActive ? 'Domínio configurado corretamente' : 'Erro na configuração do domínio'
      });
    }, 1500);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // In a real app, you would save to backend and trigger domain provisioning
      // For demo, we'll simulate saving
      await new Promise(resolve => setTimeout(resolve, 2000));

      alert('Configurações de domínio salvas com sucesso!\nAs alterações podem levar alguns minutos para serem aplicadas.');
    } catch (error) {
      alert('Erro ao salvar configurações de domínio');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Domínio</h1>
        <p className="text-muted-foreground mt-2">
          Configure os domínios e certificados SSL da sua loja
        </p>
      </div>

      <div className="grid gap-6">
        {/* Primary Domain */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>Domínio Primário</CardTitle>
                <CardDescription>
                  O endereço principal que os clientes usarão para acessar sua loja
                </CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="secondary"
                  onClick={() => handleCheckDomain(settings.primaryDomain)}
                >
                  {status?.domain === settings.primaryDomain && status?.status === 'checking' ? (
                    'Verificando...'
                  ) : (
                    'Verificar'
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Label htmlFor="primary-domain">Domínio</Label>
              <div className="flex items-center space-x-3">
                <Input
                  id="primary-domain"
                  placeholder="ex: loja.autocarro.com.br"
                  value={settings.primaryDomain}
                  onChange={(e) => handleChange('primaryDomain', e)}
                />
                <Button variant="outline" size="icon" onClick={() => handleCheckDomain(settings.primaryDomain)}>
                  <Globe className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {status && status.domain === settings.primaryDomain && (
              <div className={`p-3 rounded mb-4 ${status.status === 'active' ? 'bg-green-50 border-green-200' : status.status === 'error' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
                <div className="flex items-center space-x-2">
                  {status.status === 'active' && <Check className="h-4 w-4 text-green-600" />}
                  {status.status === 'error' && <Shield className="h-4 w-4 text-red-600" />}
                  {status.status === 'checking' && <Server className="h-4 w-4 text-yellow-600 animate-spin" />}
                  <span>
                    {status.message ||
                      (status.status === 'active' ? 'Domínio ativo e configurado corretamente' :
                       status.status === 'error' ? 'Erro na configuração. Verifique os registros DNS.' :
                       'Verificando configuração do domínio...')}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Label htmlFor="ssl-toggle">Certificado SSL</Label>
              <div className="flex items-center">
                <Switch
                  id="ssl-toggle"
                  checked={settings.sslEnabled}
                  onCheckedChange={(checked) => handleChange('sslEnabled', checked)}
                />
                <span className="ml-3">
                  {settings.sslEnabled ? 'SSL habilitado' : 'SSL desabilitado'}
                </span>
              </div>
            </div>

            {settings.sslEnabled && (
              <div className="space-y-3">
                <Label>Tipo de Certificado</Label>
                <div className="space-y-2">
                  <label className="flex items-center space-x-3">
                    <Switch
                      checked={settings.customSSL}
                      onCheckedChange={(checked) => handleChange('customSSL', checked)}
                    />
                    <span>
                      {settings.customSSL ? 'Certificado Personalizado' : 'Certificado Automático (Let\'s Encrypt)'}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {settings.sslEnabled && settings.customSSL && (
              <div className="space-y-3">
                <Label htmlFor="ssl-cert">Certificado SSL</Label>
                <Textarea
                  id="ssl-cert"
                  placeholder="Cole o conteúdo do certificado SSL aqui..."
                  value={settings.sslCertificate}
                  onChange={(e) => handleChange('sslCertificate', e)}
                  rows={5}
                />
              </div>
            )}

            {settings.sslEnabled && settings.customSSL && (
              <div className="space-y-3">
                <Label htmlFor="ssl-key">Chave Privada SSL</Label>
                <Textarea
                  id="ssl-key"
                  placeholder="Cole o conteúdo da chave privada aqui..."
                  value={settings.sslPrivateKey}
                  onChange={(e) => handleChange('sslPrivateKey', e)}
                  rows={5}
                />
              </div>
            )}

            <div className="space-y-3">
              <Label>Redirecionamento WWW</Label>
              <div className="flex items-center">
                <Switch
                  checked={settings.wwwRedirect}
                  onCheckedChange={(checked) => handleChange('wwwRedirect', checked)}
                />
                <span className="ml-3">
                  {settings.wwwRedirect ? 'Redirecionar www para domínio primário' : 'Não redirecionar www'}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <Label>CDN</Label>
              <div className="flex items-center">
                <Switch
                  checked={settings.cdnEnabled}
                  onCheckedChange={(checked) => handleChange('cdnEnabled', checked)}
                />
                <span className="ml-3">
                  {settings.cdnEnabled ? 'CDN habilitado' : 'CDN desabilitado'}
                </span>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? 'Salvando...' : 'Salvar Configurações de Domínio'}
            </Button>
          </CardFooter>
        </Card>

        {/* Secondary Domains */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>Domínios Secundários</CardTitle>
                <CardDescription>
                  Domínios adicionais que redirecionam para seu domínio primário
                </CardDescription>
              </div>
              <Button
                variant="secondary"
                onClick={handleAddDomain}
              >
                Adicionar Domínio
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {settings.secondaryDomains.length > 0 ? (
              <>
                {settings.secondaryDomains.map((domain, index) => (
                  <div key={index} className="border rounded p-4 mb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <input
                          type="text"
                          value={domain}
                          onChange={(e) => {
                            const newDomains = [...settings.secondaryDomains];
                            newDomains[index] = e.target.value;
                            setSettings(prev => ({ ...prev, secondaryDomains: newDomains }));
                          }}
                          className="w-full mb-2"
                          placeholder="ex: blog.minhaloja.com.br"
                        />
                        <Button
                          variant="secondary"
                          onClick={() => handleCheckDomain(domain)}
                        >
                          {status?.domain === domain && status?.status === 'checking' ? (
                            'Verificando...'
                          ) : (
                            'Verificar'
                          )}
                        </Button>
                      </div>
                      <Button
                        variant="danger"
                        onClick={() => handleRemoveDomain(index)}
                      >
                        Remover
                      </Button>
                    </div>

                    {status && status.domain === domain && (
                      <div className={`mt-2 p-2 rounded text-xs ${status.status === 'active' ? 'bg-green-50 border-green-200' : status.status === 'error' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
                        {status.message ||
                          (status.status === 'active' ? 'Configurado corretamente' :
                           status.status === 'error' ? 'Erro na configuração' :
                           'Verificando...')}
                      </div>
                    )}
                  </div>
                ))}
                <p className="text-xs text-muted-foreground mt-4">
                  Domínios secundários são úteis para capturar tráfego de variações comuns do seu domínio principal
                </p>
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Nenhum domínio secundário configurado</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Architecture Info */}
        <Card>
          <CardHeader>
            <CardTitle>Arquitetura de Domínios</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <h3 className="font-medium mb-2">Domínio Principal Configurado</h3>
              <p className="text-muted-foreground">
                <strong>{settings.primaryDomain}</strong>
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="font-medium mb-2">Próximos Passos</h3>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>Após salvar, o sistema provisionará automaticamente o SSL</li>
                <li>As alterações de DNS podem levar até 24 horas para propagar</li>
                <li>Você receberá uma notificação quando o domínio estiver ativo</li>
                <li>Domínios secundários serão configurados como redirecionamentos 301</li>
              </ul>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-medium mb-2">Domínios Preparados para:</h3>
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <Server className="h-5 w-5 text-blue-500" />
                  <div>
                    <div className="font-mono">loja.autocarro.com.br</div>
                    <p className="text-xs text-muted-foreground">Domínio principal - Pronto para uso</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Server className="h-5 w-5 text-purple-500" />
                  <div>
                    <div className="font-mono">www.minhaloja.com.br</div>
                    <p className="text-xs text-muted-foreground">Domínio personalizado - Futuro</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}