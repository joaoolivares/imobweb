# White-label

Cada tenant possui uma configuracao `TenantSettings`, sempre vinculada por `tenantId`.
A FASE 12 prepara branding e dominio, mas nao cria DNS, certificados ou roteamento de infraestrutura.

## Gestao autenticada

Somente `OWNER` e `ADMIN` podem consultar ou alterar a configuracao:

```text
GET   /tenant/settings
PATCH /tenant/settings
POST   /tenant/settings/hero-image
DELETE /tenant/settings/hero-image
```

O upload da imagem de destaque usa `multipart/form-data` com o campo `file` e
limite de 2 MB. A imagem aparece nas vitrines showroom e Onyx; sem ela, a
vitrine usa a foto do primeiro veiculo disponivel.

Somente `OWNER` pode excluir a revenda autenticada. A operacao remove os dados
da revenda, incluindo veiculos, vendas, leads, campanhas e imagens, e retorna
`204 No Content`:

```text
DELETE /tenant
```

Contas com vinculo a outras revendas sao preservadas e transferidas para outro
vinculo; contas exclusivas da revenda excluida tambem sao removidas.

Exemplo de atualizacao:

```json
{
  "displayName": "Minha Loja",
  "logoUrl": "https://cdn.example.com/logo.svg",
  "faviconUrl": "https://cdn.example.com/favicon.ico",
  "primaryColor": "#102A43",
  "secondaryColor": "#486581",
  "accentColor": "#F0B429",
  "customDomain": "www.minhaloja.com.br",
  "socialLinks": {
    "instagram": "https://instagram.com/minhaloja"
  },
  "phone": "+55 11 3333-4444",
  "whatsapp": "+55 11 99999-8888",
  "address": {
    "street": "Rua Exemplo",
    "city": "Sao Paulo",
    "state": "SP"
  },
  "description": "Loja de veiculos seminovos",
  "theme": {
    "mode": "light",
    "radius": "small"
  },
  "seo": {
    "title": "Minha Loja | Seminovos",
    "description": "Veiculos seminovos em Sao Paulo"
  }
}
```

## Consumo publico pela API

O frontend pode carregar branding por slug:

```text
GET /public/tenant-settings/minha-loja
```

Ou por dominio customizado:

```text
GET /public/tenant-settings/www.minhaloja.com.br
```

Tambem existe resolucao pelo header `Host`:

```text
GET /public/tenant-settings
Host: www.minhaloja.com.br
```

## Consumo pelo BFF

Com o BFF na porta `3001`:

```text
GET http://localhost:3001/branding/minha-loja
GET http://localhost:3001/branding/www.minhaloja.com.br
```

A resposta possui `tenantSlug`, identidade visual, contatos, redes sociais, tema e SEO.
O frontend deve usar `logoUrl` e `faviconUrl` diretamente, aplicar as cores como variaveis CSS e usar `seo` para montar title/meta tags.

## Dominios

O cadastro de `customDomain` apenas guarda e resolve o dominio no modelo de dominio. A configuracao de DNS, proxy, TLS e roteamento deve ser feita futuramente na infraestrutura.
