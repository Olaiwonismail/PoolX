#!/bin/bash
# Deploy the built program to devnet with the local wallet.
# Usage (from Windows): wsl -d Ubuntu -- bash scripts/deploy.sh
set -e
source "$(dirname "$0")/wsl-env.sh"
solana config set --url devnet >/dev/null
echo "deployer: $(solana address)  balance: $(solana balance)"
solana program deploy target/deploy/poolx.so \
  --program-id target/deploy/poolx-keypair.json \
  --url devnet \
  --with-compute-unit-price 50000 \
  --max-sign-attempts 30
solana program show "$(solana-keygen pubkey target/deploy/poolx-keypair.json)" --url devnet
echo "balance after: $(solana balance)"
