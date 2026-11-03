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

# Migrations are applied separately (Render preDeployCommand: npx prisma migrate deploy).
CMD ["node", "dist/main.js"]
