---
name: new-storefront-theme
description: Cria um novo theme da vitrine (storefront) do RevendaWebCar a partir de um layout em imagem (JPG/PNG) ou Figma. Muda apenas o layout; mantém filtros, funcionalidades e textos padrão do tema atual. Use quando o pedido for "criar/montar novo theme/layout da vitrine".
---

# Skill: novo theme da vitrine

Recebe um layout (JPG/PNG, arquivo ou link Figma) e implementa um novo tema, **mudando só o visual**. Referência de implementação: o tema `onyx` (Midnight Onyx). Tema padrão: `autocarro`.

## 1. Entrada
- **Imagem (JPG/PNG):** analise visualmente: paleta, tipografia, espaçamentos, raio, seções e ordem delas (header, hero, filtros, lista/cards, financiamento, avaliação, contato, rodapé), versão mobile se houver.
- **Figma:** use o MCP do Figma se disponível; senão peça export em imagem (PNG/JPG) por tela (home, estoque, detalhe, mobile). Não invente telas ausentes: derive do que existe, mantendo o padrão do Onyx.
- Defina com o usuário (ou deduza e avise): `themeName` (slug minúsculo, ex.: `aurora`), rótulo exibido, paleta (primary/secondary/accent, fundo, texto).

## 2. Paridade obrigatória (não alterar comportamento)
Todo tema deve manter, reutilizando componentes/funções compartilhados de `storefront/src/components/storefront-ui.tsx` (`StoreHeader`, `StoreContactForm`, `VehicleCard`, `Rich`, `whatsappHref`, `currency`, `fuelLabel`, `transmissionLabel`, `addressLines`, `formatPhone`):
- Busca por texto, filtro de marca e (como no padrão) modelo/ano/combustível/faixa de preço/ordenação; modos `featured` e `catalog` (`inventoryMode`).
- Simulador de financiamento (entrada %, prazo) e aviso `financeDisclaimer`.
- Avaliação do carro via WhatsApp; WhatsApp flutuante; formulário de contato (POST `/api/public/merchants/{slug}/contacts`, com honeypot).
- Detalhe do veículo: galeria de fotos, características, veículos relacionados, contato.
- Header com navegação ("Meu estoque", "Simulação & financiamento", "Avaliar meu carro", "A loja"), rodapé, conteúdo editável (`copy.*` via `Rich`), logo (inclui SVG).
- Rotas existentes (`app/page.tsx`, `estoque`, `veiculos/[slug]` e `preview/[identifier]/...`) **não mudam**: o despacho é feito dentro de `Showroom` e `StorefrontVehicleDetail`.

## 3. Textos padrão (nunca usar jargão de tema)
"Ver estoque", "Buscar estoque", "Fale com a loja", "Falar no WhatsApp", "Solicitar avaliação", "Enviar mensagem", "Encontre seu próximo carro.", "Os mais vistos", "Destaques do estoque", "QUILOMETRAGEM", "Preço do veículo", "Consulte condições de pagamento". Proibido: "acervo", "concierge" e similares.

## 4. Contraste (regra rígida)
- Tema escuro: texto `#f2f4f8`, secundário `#e5e7ee`, muted `#b8c0cc`. Nunca preto sobre fundo escuro.
- Botões sobre cor primária: texto `#fff` explícito (não depender só de `readableTextColor`) quando o resultado ficar escuro.
- Verifique legibilidade de links, labels, placeholders, inputs e botões.

## 5. Onde mexer (checklist)
1. `frontend/src/lib/themes.ts`: adicionar ao tipo `ThemeName` e ao mapa `themes` (todos os tokens de `ThemeTokens`).
2. `backend/src/modules/tenant-settings/tenant-settings.service.ts`: incluir o slug em `allowedThemeNames`.
3. `frontend/src/app/settings/branding/page.tsx`: item no `SelectItem` "Tema Base", tratamento em `handleThemeNameChange` e prévia dedicada em `ThemePreviewCustom`.
4. `frontend/src/app/theme-preview/page.tsx`: lista `themeNames` e rótulo.
5. `storefront/src/components/storefront-ui.tsx`: preset em `storeStyle().themeColors`; criar `<Nome>Showroom` e `<Nome>VehicleDetail` (mesmas props `ShowroomProps`/`VehicleDetailProps`); estender `appearance` do `StoreHeader` (classes `store-header--<slug>`, `floating-whatsapp--<slug>`); incluir no despacho de `Showroom` e `StorefrontVehicleDetail`.
6. `storefront/src/app/globals.css`: CSS escopado em `.storefront-<slug>` com classes de prefixo próprio (`<slug>-hero`, `<slug>-button-primary`...), variáveis próprias, e bloco `@media (max-width: 760px)` para mobile. Não alterar estilos de outros temas.
7. `backend/docs/white-label.md`: mencionar o tema se listar temas.

## 6. Fluxo
1. Ler o tema Onyx (componentes e CSS) como modelo e o layout recebido; listar seções e diferenças.
2. Apresentar breve plano (tokens, seções, nome) e prosseguir.
3. Implementar na ordem do checklist; mudanças cirúrgicas, sem tocar nos temas existentes.
4. Antes de codar o Next.js, leia `storefront/AGENTS.md` (versão com breaking changes; consulte `node_modules/next/dist/docs/`).
5. Validar:
   - `frontend`: `npm exec eslint -- <arquivos>` e `npx tsc --noEmit`
   - `storefront`: `npm run lint` e `npx tsc --noEmit`
   - `backend`: `npm test` (se alterou a whitelist)
   - Conferir visualmente desktop e mobile contra o layout, e que busca, filtros, financiamento, contato e WhatsApp funcionam igual ao Onyx.
6. Reportar arquivos alterados e qualquer desvio do layout (e por quê).

## Dicas de ambiente
Windows/PowerShell: sem `&&`; rodar comandos dentro de cada app. Cuidado com acentos em arquivos com encoding corrompido ao editar strings.
