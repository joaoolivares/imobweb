FROM node:22-bookworm-slim AS base

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV HOSTNAME=0.0.0.0
ENV PORT=3000

FROM base AS dev

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]

FROM base AS production

# Built with placeholders; docker-entrypoint.sh swaps in the runtime values on start,
# so no build args are required (Render does not forward env vars as build args).
ENV NEXT_PUBLIC_API_BASE_URL=__NEXT_PUBLIC_API_BASE_URL__
ENV NEXT_PUBLIC_BFF_BASE_URL=__NEXT_PUBLIC_BFF_BASE_URL__
ENV NODE_ENV=production

RUN npm run build && sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh

EXPOSE 3000

CMD ["sh", "./docker-entrypoint.sh"]
