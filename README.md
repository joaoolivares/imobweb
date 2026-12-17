"# ImobWeb

Sistema de gestão imobiliária para corretores e imobiliárias. Este repositório foi iniciado a partir do projeto Autocarro; a migração de funcionalidades ainda está em andamento. O plano das próximas adaptações está em [ROADMAP_IMOBWEB.md](./ROADMAP_IMOBWEB.md).

## Primeiro fluxo: carteira de imóveis

O painel permite cadastrar, listar, pesquisar, editar e excluir imóveis por imobiliária. Cada imóvel registra tipo, finalidade (venda ou aluguel), status, preço, área, características e localização. Os endpoints autenticados estão em `/properties`; a documentação Swagger fica em `/api`.

O acesso aos imóveis respeita o tenant da sessão. Para aplicar o schema novo em um banco existente, execute as migrations pelo processo padrão do ambiente (`prisma migrate deploy`)."

## Vitrine pública de imóveis

Imobiliárias podem exibir imóveis disponíveis na página pública `/imoveis` e em `/preview/<slug>/imoveis`. A vitrine oferece busca, filtros por tipo, finalidade, localização, preço, quartos e área, paginação, detalhes do imóvel e galeria de fotos. Imóveis indisponíveis e endereço completo/CEP não são expostos.

O formulário da página do imóvel cria um interessado no CRM associado ao imóvel e à imobiliária. A API pública usa `/public/merchants/:identifier/properties` para listagem e `/public/merchants/:identifier/properties/:slug` para detalhes."

## Desenvolvimento com Docker

Requer Docker Desktop com o mecanismo Linux/WSL 2 iniciado. Se o Docker Desktop informar que falta o WSL, instale o componente com `wsl --install --no-distribution` em um terminal PowerShell como administrador e reinicie o Windows.

1. Copie `.env.example` para `.env` e ajuste as configurações se necessário.
2. Na raiz do projeto, inicie os serviços:

   ```powershell
   docker compose up --build
   ```

O Compose inicia PostgreSQL, aplica as migrations, e sobe a API, o BFF e o front-end. Acesse:

- Front-end: http://localhost:3000
- Storefront: http://localhost:3003
- API e Swagger: http://localhost:3001/api
- Saúde da API: http://localhost:3001/health
- PostgreSQL: `localhost:5433` (o mapeamento padrão evita conflito com instalações locais)

Os fontes do back-end, do front-end e da storefront são montados nos containers para desenvolvimento com recarga automática. Os dados do PostgreSQL ficam no volume `postgres_data`; as dependências ficam em volumes separados. Para parar os serviços sem apagar os dados, execute `docker compose down`.

As credenciais e chaves padrão do `.env.example` são apenas para desenvolvimento local; troque-as antes de expor os serviços.

> As integrações e instruções abaixo que mencionam veículos, FIPE, campanhas automotivas ou marketplaces ainda pertencem à base original e não fazem parte do fluxo imobiliário inicial. Elas serão adaptadas ou removidas nas próximas etapas; não use essas integrações como configuração de produção do ImobWeb.

## Usar PostgreSQL do Supabase

O backend já usa PostgreSQL com Prisma. Para conectar o ambiente Docker ao Supabase:

1. No painel do projeto Supabase, abra **Connect** e copie a connection string do **Session Pooler** (porta `5432`). Ela funciona com as migrations do Prisma; evite a connection string do Transaction Pooler para esse fluxo.
2. Copie `.env.example` para `.env` e substitua `DATABASE_URL` pela string do Supabase. Mantenha `sslmode=require` e `schema=public` nos parâmetros da URL. Se a senha tiver caracteres especiais, faça URL-encode antes de inseri-la.
3. Execute `docker compose up --build`. O serviço `migrate` aplica as migrations existentes no banco Supabase antes de iniciar a API.

Para executar o backend diretamente na máquina, configure a mesma `DATABASE_URL` em `backend/.env`. Não compartilhe nem versione o arquivo `.env`. A conexão Supabase será usada pela aplicação; o serviço PostgreSQL local ainda pode ser iniciado pelo Compose, mas não será o banco utilizado.

## Produção na VPS Hostinger

O guia completo (DNS, Docker, HTTPS e variáveis) está em [deploy/hostinger/README.md](./deploy/hostinger/README.md). Na VPS:

```bash
cp deploy/hostinger/.env.example .env.production
bash deploy/hostinger/setup-vps.sh
bash deploy/hostinger/deploy.sh
```

No cadastro de veículos, selecione marca, modelo/versão e ano/combustível nos próprios campos do formulário; esses valores também são usados no cadastro. O preço FIPE aparece após a seleção e é consultado novamente ao salvar: valores mais de 20% abaixo ou acima exigem confirmação. Se a consulta de validação estiver indisponível, é possível confirmar o salvamento sem comparação. A edição não realiza essa verificação. A consulta utiliza o BFF configurado em `NEXT_PUBLIC_BFF_BASE_URL`, que mantém respostas FIPE em cache por até seis horas.

## Storage (Supabase) e deploy no Render

- Fotos de ve�culos usam Supabase Storage: crie um bucket (ex.: `vehicle-media`, p�blico) e defina `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_STORAGE_BUCKET`. Sem bucket configurado em desenvolvimento, usa-se armazenamento local mock.
- Render: o [render.yaml](./render.yaml) (Blueprint) cria o Postgres e o web service Docker (`backend/Dockerfile`, target `production`), roda `prisma migrate deploy` no pre-deploy e usa `/health`. Preencha no painel: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MARKETPLACE_CREDENTIALS_KEY`, `CORS_ORIGIN` e, se aplic�vel, `OPENAI_API_KEY`.


### Chat do Autocarro IA

A API oferece sessões públicas de chat vinculadas ao tenant e usa ferramentas de estoque e CRM no backend. Para respostas com OpenAI, configure `OPENAI_API_KEY` e `AI_PROVIDER=openai`; `CHAT_AI_PROVIDER` pode sobrescrever o provider do chat e `CHAT_AI_MODEL` pode selecionar um modelo diferente. O provider `mock` permanece como padrão de desenvolvimento e não deve ser usado como resposta real de produção.

Uma resposta 429 da OpenAI pode indicar limite de requisições, créditos esgotados ou limite de gasto. Os logs da API incluem o código da OpenAI quando reconhecido; confira o faturamento e os limites do projeto na plataforma OpenAI.

O widget aparece no showroom e nas páginas de veículos, mantém a sessão no navegador e retoma as mensagens persistidas quando o visitante retorna. O visitante pode solicitar a exclusão do histórico no próprio chat. Os limites por minuto podem ser ajustados com `CHAT_SESSION_CREATE_PER_MINUTE`, `CHAT_TENANT_RPM`, `CHAT_SESSION_RPM` e `CHAT_HISTORY_RPM`. As requisições podem vir da origem exata de um domínio próprio já validado e configurado em `TenantSettings.customDomain` ou de uma origem explicitamente listada em `CORS_ORIGIN` (inclua o domínio público da storefront para habilitar previews). CORS não substitui autenticação nem isolamento por tenant.

Para instalar o mesmo atendimento em um site externo, inclua o script servido pela storefront e informe o identificador da loja e a URL pública da API:

```html
<script
  src="https://URL-PUBLICA-DA-STOREFRONT/chat-widget.v1.js"
  data-merchant="slug-da-loja"
  data-api-base="https://URL-PUBLICA-DA-API"
  data-color="#1264a3"
  defer
></script>
```

O site de instalação deve usar HTTPS e corresponder exatamente ao domínio próprio previamente validado e cadastrado na loja. A equipe deve configurar DNS/TLS e o domínio na plataforma antes de distribuir o snippet. O script comunica diretamente com a API, sem segredo no navegador; a API continua validando origem, sessão e tenant em cada operação. Em ambiente local, também pode ser carregado como `/chat-widget.js`.

Vendedores acessam **Conversas do chat** no painel para assumir atendimentos transferidos, responder e finalizar. O histórico fica vinculado ao tenant e é removido quando o visitante usa **Excluir histórico** ou quando o tenant é removido. A configuração de provider mock é apenas para desenvolvimento; configure provider real em produção.

### Validar as imagens de produ��o localmente

`docker compose -f docker-compose.prod.yml up --build` sobe Postgres, api, bff, frontend e storefront com os mesmos targets `production` usados no Render. No Render, preencha as URLs p�blicas: `NEXT_PUBLIC_API_BASE_URL`/`NEXT_PUBLIC_BFF_BASE_URL` (frontend, lidas na inicialização), `API_BASE_URL` (bff), `STOREFRONT_API_URL` (storefront) e `CORS_ORIGIN` (api/bff, com as URLs do frontend e storefront).
