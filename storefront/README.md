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

## Primeiro tema

`showroom` usa os dados de branding da revenda, apresenta uma vitrine responsiva do estoque disponível e encaminha contatos para WhatsApp/telefone quando cadastrados. A escolha entre vários templates ainda não está ativa; os próximos temas serão definidos em iterações posteriores.

## Verificações

```powershell
npm run lint
npm run build
```
