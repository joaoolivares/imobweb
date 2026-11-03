"# RevendaWebCar" 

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

As credenciais e chaves padrão do `.env.example` são apenas para desenvolvimento local; troque-as antes de expor os serviços."

## Storage (Supabase) e deploy no Render

- Fotos de ve�culos usam Supabase Storage: crie um bucket (ex.: `vehicle-media`, p�blico) e defina `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_STORAGE_BUCKET`. Sem bucket configurado em desenvolvimento, usa-se armazenamento local mock.
- Render: o [render.yaml](./render.yaml) (Blueprint) cria o Postgres e o web service Docker (`backend/Dockerfile`, target `production`), roda `prisma migrate deploy` no pre-deploy e usa `/health`. Preencha no painel: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MARKETPLACE_CREDENTIALS_KEY`, `CORS_ORIGIN` e, se aplic�vel, `OPENAI_API_KEY`.


### Validar as imagens de produ��o localmente

`docker compose -f docker-compose.prod.yml up --build` sobe Postgres, api, bff, frontend e storefront com os mesmos targets `production` usados no Render. No Render, preencha as URLs p�blicas: `NEXT_PUBLIC_API_BASE_URL`/`NEXT_PUBLIC_BFF_BASE_URL` (frontend, lidas na inicialização), `API_BASE_URL` (bff), `STOREFRONT_API_URL` (storefront) e `CORS_ORIGIN` (api/bff, com as URLs do frontend e storefront).

