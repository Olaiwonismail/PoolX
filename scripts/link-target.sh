#!/bin/bash
# Builds on /mnt/c are slow. Keep cargo's target dir on WSL's own disk and
# symlink it into the repo, keeping the program keypair.
set -e
source "$(dirname "$0")/wsl-env.sh"
pkill -f 'anchor build' 2>/dev/null || true
pkill -f '__anchor_private_print_idl' 2>/dev/null || true
pkill -f cargo-build-sbf 2>/dev/null || true
sleep 1
NATIVE="$HOME/poolx-target"
mkdir -p "$NATIVE/deploy"
if [ -L target ]; then
  echo "target already linked -> $(readlink target)"
else
  cp -n target/deploy/poolx-keypair.json "$NATIVE/deploy/" 2>/dev/null || true
  rm -rf target
  ln -s "$NATIVE" target
fi
ls -la target/ target/deploy/
