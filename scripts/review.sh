#!/bin/bash
# Merchant review as the config admin. Usage (from Windows):
#   wsl -d Ubuntu -- bash scripts/review.sh                          list the review queue
#   wsl -d Ubuntu -- bash scripts/review.sh <wallet> verified|rejected|suspended [note]
#   wsl -d Ubuntu -- bash scripts/review.sh --set-admin <wallet>     make another wallet the admin
source "$(dirname "$0")/wsl-env.sh"
cd app
node scripts/review.ts "$@"
