#!/bin/bash
# Seed devnet demo vaults. Usage (from Windows): wsl -d Ubuntu -- bash scripts/seed.sh [plan-key]
source "$(dirname "$0")/wsl-env.sh"
cd app
node scripts/seed.ts "$@"
