#!/bin/sh
set -e

mkdir -p /app/host_keys
mkdir -p /app/data

if [ ! -f /app/host_keys/ssh_host_ed25519_key ]; then
  ssh-keygen -t ed25519 -f /app/host_keys/ssh_host_ed25519_key -N ""
fi

exec "$@"
