#!/usr/bin/env bash
# Preparação da VPS Ubuntu (Hostinger): Docker, firewall e swap.
# Execute como root: bash deploy/hostinger/setup-vps.sh
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Execute como root (sudo -i)."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get upgrade -y
apt-get install -y ca-certificates curl git ufw

# Libera 80/443 caso Apache/Nginx da imagem da Hostinger já estejam ocupando.
systemctl stop apache2 nginx 2>/dev/null || true
systemctl disable apache2 nginx 2>/dev/null || true

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi

systemctl enable --now docker
usermod -aG docker "${SUDO_USER:-root}" || true

if [[ ! -f /swapfile ]]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo
echo "VPS pronta. Próximos passos:"
echo "  1. Clone o repositório (ex.: /opt/autocarro)"
echo "  2. Copie deploy/hostinger/.env.example para .env.production e preencha"
echo "  3. Rode bash deploy/hostinger/deploy.sh"
echo
docker --version
docker compose version
