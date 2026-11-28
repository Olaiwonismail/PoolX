#!/bin/bash
# Copy the generated IDL and TS types into the web app.
source "$(dirname "$0")/wsl-env.sh"
cp target/idl/poolx.json app/src/idl/poolx.json
cp target/types/poolx.ts app/src/idl/poolx.ts
echo "IDL synced: $(grep -o '"address": "[^"]*"' app/src/idl/poolx.json)"
