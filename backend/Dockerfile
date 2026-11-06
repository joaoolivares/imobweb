FROM node:22-bookworm-slim AS base

WORKDIR /app

# Placeholder only so `prisma generate` can load prisma.config.ts at build time.
ARG DATABASE_URL=postgresql://build:build@localhost:5432/build?schema=public

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN DATABASE_URL=$DATABASE_URL npm ci

COPY . .

FROM base AS dev

EXPOSE 3001 3002

CMD ["npm", "run", "start:dev"]

FROM base AS production

ENV NODE_ENV=production

RUN npm run build

EXPOSE 3001

# The API applies pending migrations on boot (idempotent), since Render's preDeployCommand
# isn't available on every plan. API_BASE_URL is only set on the BFF service, so one image
# can serve both roles even when the platform doesn't override the start command.
CMD ["sh", "-c", "if [ -n \"$API_BASE_URL\" ]; then exec node dist/bff-main.js; else npx prisma migrate deploy && exec node dist/main.js; fi"]
