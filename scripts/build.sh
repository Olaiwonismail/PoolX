#!/bin/bash
# Usage (from Windows): wsl -d Ubuntu -- bash scripts/build.sh
source "$(dirname "$0")/wsl-env.sh"
echo "program id from keypair: $(solana-keygen pubkey target/deploy/poolx-keypair.json)"
anchor build 2>&1 | grep -vE '^\s+(Compiling|Downloaded|Downloading|Checking) ' | grep -v '^warning: use of deprecated' | tail -n 120
status=${PIPESTATUS[0]}
echo "BUILD EXIT: $status"
ls -la target/deploy target/idl target/types 2>/dev/null
exit $status
