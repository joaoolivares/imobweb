# Deploy na VPS Hostinger

O RevendaWebCar sobe com Docker: PostgreSQL, API, BFF, painel (frontend), vitrine (storefront) e Caddy (HTTPS automático).

Recomendação de VPS: **Ubuntu 22.04 ou 24.04**, **4 GB de RAM** (mínimo; 8 GB é mais confortável). Os planos com 1 GB não aguentam os cinco processos Node + Postgres.

## Hostinger Node.js Web Apps (sem VPS)

Este fluxo não usa Docker nem Caddy. Crie uma aplicação para o BFF e outra para a vitrine, usando o mesmo repositório e definindo o diretório raiz de cada projeto. Se o hPanel não aceitar monorepo/diretório raiz, envie um ZIP separado com os arquivos de cada pasta na raiz do ZIP.

| Aplicação | Diretório raiz | Build | Start |
| --- | --- | --- | --- |
| BFF | `backend` | `npm ci && npm run build` | `npm run start:bff:prod` (ou `APP_MODE=bff` se o hPanel fixar o entry point) |
| Vitrine | `storefront` | `npm ci && npm run build` | `npm start` |

O `.npmrc` do backend inclui `devDependencies` durante a instalação, pois o Nest CLI e o TypeScript são necessários para compilar a aplicação, mesmo quando o ambiente usa `NODE_ENV=production`.

No BFF, configure `NODE_ENV=production`, `API_BASE_URL=https://api.revendawebcar.com.br` e `CORS_ORIGIN=https://admin.revendawebcar.com.br,https://vitrine.revendawebcar.com.br,https://revendawebcar.com.br`. Se o hPanel não permitir alterar o entry point e sempre iniciar `main.js`, configure `APP_MODE=bff` somente no app do BFF; o entry point selecionará `BffModule` sem carregar o módulo de autenticação da API. O `npm ci` gera o Prisma Client com uma URL local de build quando `DATABASE_URL` não está definida; isso não conecta ao banco. Deixe o hPanel fornecer `PORT`; não defina `BFF_PORT` se a plataforma injeta `PORT`.

Configure `DATABASE_URL` com a conexão Supabase no app da API em tempo de execução e também no ambiente usado para executar migrations. Nunca use a URL local temporária de build para iniciar a API ou aplicar migrations.

Na vitrine, configure `NODE_ENV=production` e `STOREFRONT_API_URL=https://api.revendawebcar.com.br`.

No app existente do painel, configure `NEXT_PUBLIC_API_BASE_URL=https://api.revendawebcar.com.br` e `NEXT_PUBLIC_BFF_BASE_URL=https://bff.revendawebcar.com.br` antes de gerar um novo build. Essas variáveis `NEXT_PUBLIC_*` são incorporadas ao build do Next.js.

No app da API, mantenha `DATABASE_URL` apontando para o Session Pooler do Supabase (porta 5432, com SSL), `JWT_SECRET`, `MARKETPLACE_CREDENTIALS_KEY` e `CORS_ORIGIN` incluindo `https://revendawebcar.com.br`. Para fotos, configure também `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET` e `SUPABASE_STORAGE_PUBLIC`. Para enviar solicitações da landing, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` e `SMTP_FROM` com as credenciais do provedor de e-mail. Não coloque valores secretos no repositório.

Associe cada domínio ao app correspondente no hPanel: `admin.revendawebcar.com.br` ao painel, `api.revendawebcar.com.br` à API, `bff.revendawebcar.com.br` ao BFF e `vitrine.revendawebcar.com.br` à vitrine. Preserve `revendawebcar.com.br` no app da landing. Use os registros DNS e o SSL indicados pelo hPanel para cada app; não use os destinos de VPS/Caddy das instruções abaixo.

## Arquitetura

| Host (exemplo) | Serviço |
| --- | --- |
| `revendawebcar.com.br` | Landing |
| `app.revendawebcar.com.br` | Painel |
| `api.revendawebcar.com.br` | API / Swagger em `/api` |
| `bff.revendawebcar.com.br` | BFF (FIPE etc.) |
| `vitrine.revendawebcar.com.br` | Storefront |

Só as portas **22**, **80** e **443** ficam abertas. Postgres não é publicado na internet.

## 1. DNS na Hostinger

No hPanel, crie registros **A** (IPv4) para o IP da VPS:

- `@` (domínio raiz)
- `app`
- `api`
- `bff`
- `vitrine`

TTL 300. Espere a propagação (pode levar alguns minutos). Sem DNS correto o certificado Let's Encrypt falha.

Se o domínio ainda aponta para a hospedagem compartilhada, os A records precisam ir para o **IP da VPS**, não do site compartilhado.

## 2. Primeiro acesso SSH

No hPanel da VPS: ative SSH, copie o IP e entre:

```bash
ssh root@IP_DA_VPS
```

## 3. Preparar a VPS

Com o repositório já na máquina (ou depois do clone):

```bash
git clone SEU_REPOSITORIO /opt/autocarro
cd /opt/autocarro
bash deploy/hostinger/setup-vps.sh
```

O script instala Docker, cria 2 GB de swap, libera firewall (SSH/80/443) e desliga Apache/Nginx que às vezes vêm na imagem da Hostinger.

## 4. Segredos e `.env.production`

```bash
cd /opt/autocarro
cp deploy/hostinger/.env.example .env.production
nano .env.production
```

Preencha:

- Os cinco hosts com o seu domínio
- `ACME_EMAIL`
- `CORS_ORIGIN` com as URLs `https://` do painel, da vitrine e da landing (sem barra no final)
- Senha do Postgres e a mesma senha dentro de `DATABASE_URL`
- Chaves:

```bash
openssl rand -base64 48   # JWT_SECRET
openssl rand -base64 32   # MARKETPLACE_CREDENTIALS_KEY
```

- `SUPABASE_*` e `OPENAI_API_KEY` (os mesmos valores que você já usa)

Não commite `.env.production`.

## 5. Subir a aplicação

```bash
cd /opt/autocarro
bash deploy/hostinger/deploy.sh
```

A primeira build demora vários minutos. Depois:

- Landing: `https://SEU_DOMINIO`
- Painel: `https://app.SEU_DOMINIO`
- Saúde da API: `https://api.SEU_DOMINIO/health`

## 6. Atualizar depois de um `git push`

```bash
cd /opt/autocarro
git pull
bash deploy/hostinger/deploy.sh
```

As migrations do Prisma rodam na subida do container `api`. O volume `postgres_data` preserva o banco.

## SEO da landing

A landing é servida como arquivos estáticos do diretório `landing/`. As páginas HTML, `robots.txt`, `sitemap.xml`, `llms.txt` e os recursos da pasta são publicados junto com o deploy.

Depois de publicar:

1. Verifique a propriedade do domínio no Google Search Console.
2. Envie `https://revendawebcar.com.br/sitemap.xml` no Search Console e confira se as URLs foram lidas sem erros.
3. Use a inspeção de URL para verificar a homepage e as páginas principais; solicite recrawl após alterações importantes.
4. Teste as páginas em dispositivos móveis e no PageSpeed Insights; monitore os relatórios de indexação e Core Web Vitals.
5. Confirme se títulos, conteúdo, preços e integrações publicados continuam corretos. O sitemap e os dados estruturados não garantem posições específicas nos resultados.

As páginas atuais incluem `/recursos.html`, `/gestao-de-estoque.html`, `/crm-para-revendas.html`, `/integracoes.html`, `/planos.html`, `/perguntas-frequentes.html` e `/demonstracao.html`, além das páginas institucionais e legais.

## Problemas comuns

**Certificado não emite**  
DNS ainda não aponta para a VPS, ou as portas 80/443 estão bloqueadas no firewall da Hostinger (hPanel → Firewall) além do `ufw`.

**502 no Caddy**  
O app ainda está compilando ou a API não passou no healthcheck:

```bash
docker compose -f docker-compose.hostinger.yml --env-file .env.production logs -f api
```

**CORS no navegador**  
`CORS_ORIGIN` precisa listar exatamente as origens HTTPS do painel e da vitrine.

**Memória**  
Se o servidor travar no `docker compose build`, use VPS com 4 GB+ e confirme que o swap de 2 GB existe (`swapon --show`).

**Fotos de veículos**  
Continuam no Supabase; a VPS não substitui o bucket.

## Comandos úteis

```bash
docker compose -f docker-compose.hostinger.yml --env-file .env.production ps
docker compose -f docker-compose.hostinger.yml --env-file .env.production logs -f
docker compose -f docker-compose.hostinger.yml --env-file .env.production restart api
```
