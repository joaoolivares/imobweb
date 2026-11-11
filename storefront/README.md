# RevendaWebCar Storefront

Aplicação pública independente do painel administrativo. A primeira versão contém um único tema de vitrine (`showroom`) e consome os dados públicos do backend existente.

## Desenvolvimento

Instale as dependências uma vez e execute o servidor em uma porta diferente do painel:

```powershell
npm install
npm run dev -- --port 3003
```

Abra `http://localhost:3003`. Sem um domínio encaminhado, a página inicial mostra a entrada de prévia por slug. Exemplo:

```text
http://localhost:3003/preview/minha-revenda
```

O backend local usa `http://localhost:3001` por padrão. Para apontar a outro ambiente, defina `STOREFRONT_API_URL` no `.env.local`, baseado no [.env.example](.env.example).

## Rotas

- `/`: resolve a revenda pelo host e renderiza a vitrine pública.
- `/preview/:identifier`: prévia local por slug ou domínio da revenda.
- `/veiculos/:slug`: detalhe do veículo no domínio da revenda.
- `/preview/:identifier/veiculos/:slug`: detalhe na prévia por slug.

O storefront usa `GET /public/merchants/:identifier/layout`, `GET /public/merchants/:identifier/vehicles` e `GET /public/merchants/:identifier/vehicles/:slug`. As respostas são públicas e limitadas ao tenant identificado pelo slug/domínio; nenhum token do painel é enviado.

## Temas da vitrine

O tema `autocarro` (padrão) mantém o layout claro original. O tema `onyx` adiciona a experiência Midnight Onyx, com fundo escuro, acentos dourados, home com destaque cinematográfico e página de veículo com galeria ampla e painel de contato. Ambos usam os mesmos dados, cartões, filtros, contatos e recursos de vitrine; a seleção é feita em **Configurações > Branding > Tema Base**.

## Verificações

```powershell
npm run lint
npm run build
node --experimental-strip-types --test test\chat-proxy.test.mjs
```
