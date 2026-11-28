#!/bin/bash
# Keeper run: liquidate overdue draws. Usage: wsl -d Ubuntu -- bash scripts/liquidate.sh [vault] [delay-secs]
source "$(dirname "$0")/wsl-env.sh"
[ -n "$2" ] && sleep "$2"
cd app
node scripts/liquidate.ts ${1:+"$1"}
