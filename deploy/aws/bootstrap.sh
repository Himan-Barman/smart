#!/bin/bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
if [ ! -e /swapfile ]; then
  fallocate -l 1G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
apt-get update
apt-get install -y docker.io docker-compose-v2 curl python3 ca-certificates
systemctl enable --now docker
install -d -m 700 /opt/smart-campus
