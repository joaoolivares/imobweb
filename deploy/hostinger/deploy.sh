#!/usr/bin/env bash
# Atualiza e sobe a stack na VPS.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

if [[ ! -f .env.production ]]; then
  echo "Falta .env.production na raiz. Copie de deploy/hostinger/.env.example"
  exit 1
fi

docker compose -f docker-compose.hostinger.yml --env-file .env.production up -d --build
docker compose -f docker-compose.hostinger.yml --env-file .env.production ps
echo
echo "Logs da API: docker compose -f docker-compose.hostinger.yml --env-file .env.production logs -f api"
