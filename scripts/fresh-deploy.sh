#!/bin/bash
# Account layouts changed: retire the old devnet program (reclaiming its rent) and deploy
# under a fresh program id. Usage (from Windows): wsl -d Ubuntu -- bash scripts/fresh-deploy.sh
set -e
source "$(dirname "$0")/wsl-env.sh"
KP=target/deploy/poolx-keypair.json
OLD=$(solana-keygen pubkey "$KP")
echo "== retiring $OLD"
cp "$KP" "target/deploy/poolx-keypair-$OLD.json"
solana program close "$OLD" --bypass-warning --url devnet || echo "(close failed; continuing)"
solana-keygen new --no-bip39-passphrase --silent --force -o "$KP"
anchor keys sync
echo "== new program id: $(solana-keygen pubkey "$KP")"
bash scripts/build.sh
bash scripts/test.sh
bash scripts/deploy.sh
bash scripts/sync-idl.sh
